import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, KeyboardEvent, PointerEvent } from "react";
import {
  getProjectMediaData,
  removeProjectMedia,
  reorderProjectMedia,
  replaceProjectMedia,
  retryProjectMediaCleanup,
  uploadProjectMedia,
  validateProjectMediaFile,
} from "../../lib/project-media-admin.ts";
import type { ProjectMedia } from "../../lib/project-media-admin.ts";
import { invalidatePublicPortfolioCache } from "../../lib/public-content-cache.ts";
import { useConfirm, useToast } from "../../shared/components/Toast.tsx";
import { AdminMediaSkeleton } from "../../shared/components/Skeletons.tsx";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { adminQueryKeys } from "../shared/query-client.ts";
import { MediaOrderList } from "./MediaOrderList.tsx";

type ProjectMediaManagerProps = {
  projectId: string | null;
  projectName: string;
  onRegisterPendingSave?: (
    save: ((id: string) => Promise<boolean>) | null,
  ) => void;
};

type DraftMedia = {
  token: string;
  file: File;
  previewUrl: string;
  digest: string;
};
type DuplicateMatch =
  | { kind: "draft"; label: string }
  | { kind: "saved"; label: string };

async function fileDigest(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

function imageAltText(projectName: string, position: number) {
  const name = projectName.trim() || "Project";
  return `${name} image ${position}`;
}

export function ProjectMediaManager({
  projectId,
  projectName,
  onRegisterPendingSave,
}: ProjectMediaManagerProps) {
  const toast = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const mediaQuery = useQuery({
    queryKey: adminQueryKeys.projectMedia(projectId),
    enabled: Boolean(projectId),
    queryFn: () =>
      projectId
        ? getProjectMediaData(projectId)
        : Promise.resolve({ media: [], cleanups: [] }),
  });
  const media = mediaQuery.data?.media ?? [];
  const cleanups = mediaQuery.data?.cleanups ?? [];
  const [draftFiles, setDraftFiles] = useState<DraftMedia[]>([]);
  const [replacementFiles, setReplacementFiles] = useState<Record<string, DraftMedia>>({});
  const [removedMediaIds, setRemovedMediaIds] = useState<Set<string>>(() => new Set());
  const [mediaOrder, setMediaOrder] = useState<string[]>([]);
  const [draggingMedia, setDraggingMedia] = useState<string | null>(null);
  const [dragOverMedia, setDragOverMedia] = useState<string | null>(null);
  const [mediaOrderMessage, setMediaOrderMessage] = useState("");
  const dragMediaMoved = useRef(false);
  const loading = Boolean(projectId) && mediaQuery.isPending;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const uploadingRef = useRef(false);
  const mediaDigestCache = useRef(new Map<string, Promise<string>>());
  const draftPreviewUrls = useRef(new Set<string>());
  const removedMediaIdsRef = useRef(new Set<string>());

  useEffect(() => {
    if (mediaQuery.data) setError("");
    else if (mediaQuery.error) {
      setError(
        mediaQuery.error instanceof Error
          ? mediaQuery.error.message
          : "Project media could not be loaded.",
      );
    }
  }, [mediaQuery.data, mediaQuery.error]);
  useEffect(() => {
    const available = new Set(media.map((item) => item.id));
    const availableDrafts = new Set(draftFiles.map(({ token }) => token));
    setMediaOrder((current) => {
      const retained = current.filter((token) =>
        token.startsWith("draft:")
          ? availableDrafts.has(token)
          : available.has(token),
      );
      const present = new Set(retained);
      const added = media
        .map((item) => item.id)
        .filter((id) => available.has(id) && !present.has(id));
      const addedDrafts = draftFiles
        .map(({ token }) => token)
        .filter((token) => !present.has(token));
      return [...retained, ...added, ...addedDrafts];
    });
  }, [media, draftFiles, removedMediaIds]);
  const reload = async () => {
    const result = await mediaQuery.refetch();
    if (result.error)
      setError(
        result.error instanceof Error
          ? result.error.message
          : "Project media could not be loaded.",
      );
  };
  useEffect(() => {
    onRegisterPendingSave?.(saveMediaChanges);
    return () => onRegisterPendingSave?.(null);
  });
  useEffect(
    () => () => {
      draftPreviewUrls.current.forEach((previewUrl) => URL.revokeObjectURL(previewUrl));
      draftPreviewUrls.current.clear();
    },
    [],
  );
  const perform = async <T,>(
    action: () => Promise<T>,
    successMessage: string | ((result: T) => string),
  ): Promise<T | null> => {
    setBusy(true);
    setError("");
    try {
      const result = await action();
      invalidatePublicPortfolioCache();
      await queryClient.invalidateQueries({
        queryKey: adminQueryKeys.projectMedia(projectId),
      });
      await reload();
      const message =
        typeof successMessage === "function"
          ? successMessage(result)
          : successMessage;
      if (message) toast("success", message);
      return result;
    } catch (actionError) {
      await reload();
      const message =
        actionError instanceof Error
          ? actionError.message
          : "The media change could not be saved.";
      setError(message);
      toast("error", message);
      return null;
    } finally {
      setBusy(false);
    }
  };

  const createDraft = (file: File, digest: string): DraftMedia => {
    const previewUrl = URL.createObjectURL(file);
    draftPreviewUrls.current.add(previewUrl);
    return {
      token: `draft:${crypto.randomUUID()}`,
      file,
      previewUrl,
      digest,
    };
  };
  const releaseDraft = (draft: DraftMedia) => {
    URL.revokeObjectURL(draft.previewUrl);
    draftPreviewUrls.current.delete(draft.previewUrl);
  };
  const getMediaDigest = (item: (typeof media)[number]) => {
    const cached = mediaDigestCache.current.get(item.storage_path);
    if (cached) return cached;
    const digest = fetch(item.url)
      .then((response) => {
        if (!response.ok) throw new Error("Could not read a saved project image.");
        return response.blob();
      })
      .then(fileDigest);
    mediaDigestCache.current.set(item.storage_path, digest);
    void digest.catch(() => mediaDigestCache.current.delete(item.storage_path));
    return digest;
  };
  const refreshMediaForDuplicateCheck = async () => {
    if (!projectId) return media;
    const data = await getProjectMediaData(projectId);
    queryClient.setQueryData(adminQueryKeys.projectMedia(projectId), data);
    return data.media;
  };
  const isDuplicateFile = async (
    file: File,
    digest: string,
    extraDrafts: DraftMedia[] = [],
    replacingMediaId?: string,
    existingMedia: (typeof media) = media,
  ): Promise<DuplicateMatch | null> => {
    const staged = [
      ...draftFiles,
      ...Object.entries(replacementFiles)
        .filter(([id]) => !removedMediaIds.has(id))
        .map(([, draft]) => draft),
      ...extraDrafts,
    ];
    const stagedMatch = staged.find(
      (draft) => draft.file.size === file.size && draft.digest === digest,
    );
    if (stagedMatch) return { kind: "draft", label: stagedMatch.file.name };
    for (const item of existingMedia) {
      if (
        removedMediaIds.has(item.id) ||
        removedMediaIdsRef.current.has(item.id) ||
        replacementFiles[item.id] ||
        item.id === replacingMediaId ||
        Number(item.size_bytes) !== file.size
      )
        continue;
      if ((await getMediaDigest(item)) === digest)
        return { kind: "saved", label: item.alt_text || "Project image" };
    }
    return null;
  };

  const handleAddFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!selectedFiles.length || busy) return;
    setBusy(true);
    setError("");
    const accepted: DraftMedia[] = [];
    try {
      const latestMedia = await refreshMediaForDuplicateCheck();
      for (const file of selectedFiles) {
        const validationError = validateProjectMediaFile(file);
        if (validationError) {
          setError(validationError);
          toast("error", validationError);
          continue;
        }
        const digest = await fileDigest(file);
        const duplicate = await isDuplicateFile(
          file,
          digest,
          accepted,
          undefined,
          latestMedia,
        );
        if (duplicate) {
          toast(
            "error",
            duplicate.kind === "draft"
              ? `This file is already in pending image changes (${duplicate.label}).`
              : `An identical image is still saved in this project (${duplicate.label}).`,
          );
          continue;
        }
        accepted.push(createDraft(file, digest));
      }
      if (accepted.length) {
        setDraftFiles((current) => [...current, ...accepted]);
        setMediaOrder((current) => [
          ...current,
          ...accepted.map(({ token }) => token),
        ]);
      }
    } catch (duplicateCheckError) {
      const message = duplicateCheckError instanceof Error
        ? duplicateCheckError.message
        : "Could not check whether this image is already uploaded.";
      setError(message);
      toast("error", message);
      accepted.forEach(releaseDraft);
    } finally {
      setBusy(false);
    }
  };

  const handleReplace = async (
    item: ProjectMedia,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;
    const validationError = validateProjectMediaFile(file);
    if (validationError) {
      setError(validationError);
      toast("error", validationError);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const latestMedia = await refreshMediaForDuplicateCheck();
      const digest = await fileDigest(file);
      const duplicate = await isDuplicateFile(
        file,
        digest,
        [],
        item.id,
        latestMedia,
      );
      if (duplicate) {
        toast(
          "error",
          duplicate.kind === "draft"
            ? `This file is already in pending image changes (${duplicate.label}).`
            : `An identical image is still saved in this project (${duplicate.label}).`,
        );
        return;
      }
      const draft = createDraft(file, digest);
      const previous = replacementFiles[item.id];
      if (previous) releaseDraft(previous);
      setReplacementFiles((current) => ({ ...current, [item.id]: draft }));
    } catch (duplicateCheckError) {
      const message = duplicateCheckError instanceof Error
        ? duplicateCheckError.message
        : "Could not check whether this image is already uploaded.";
      setError(message);
      toast("error", message);
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveDraft = (token: string) => {
    const draft = draftFiles.find((item) => item.token === token);
    if (!draft) return;
    releaseDraft(draft);
    setDraftFiles((current) => current.filter((item) => item.token !== token));
    setMediaOrder((current) => current.filter((item) => item !== token));
  };

  const handleClearReplacement = (item: ProjectMedia) => {
    const draft = replacementFiles[item.id];
    if (draft) releaseDraft(draft);
    setReplacementFiles((current) => {
      const next = { ...current };
      delete next[item.id];
      return next;
    });
  };

  const refreshTargetMedia = async (targetProjectId: string) => {
    const data = await getProjectMediaData(targetProjectId);
    queryClient.setQueryData(
      adminQueryKeys.projectMedia(targetProjectId),
      data,
    );
  };

  const applyOrder = (next: string[], movedToken: string) => {
    setMediaOrder(next);
    setMediaOrderMessage(
      `Image moved to position ${next.indexOf(movedToken) + 1} of ${next.length}.`,
    );
  };

  const moveOrderItem = (token: string, direction: -1 | 1) => {
    const index = mediaOrder.indexOf(token);
    const target = index + direction;
    if (target < 0 || target >= mediaOrder.length) return;
    const next = [...mediaOrder];
    [next[index], next[target]] = [next[target], next[index]];
    applyOrder(next, token);
  };

  const startMediaDrag = (
    event: PointerEvent<HTMLLIElement>,
    token: string,
  ) => {
    if ((event.target as HTMLElement).closest("button, input, label")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragMediaMoved.current = false;
    setDraggingMedia(token);
  };
  const moveMediaDrag = (event: PointerEvent<HTMLLIElement>, token: string) => {
    if (!draggingMedia || draggingMedia !== token) return;
    const target = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>("[data-media-order-token]")
      ?.dataset.mediaOrderToken;
    setDragOverMedia(target ?? null);
    if (target && target !== token && !removedMediaIds.has(target))
      dragMediaMoved.current = true;
  };
  const finishMediaDrag = (
    event: PointerEvent<HTMLLIElement>,
    token: string,
  ) => {
    if (draggingMedia !== token) return;
    const target = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>("[data-media-order-token]")
      ?.dataset.mediaOrderToken;
    if (dragMediaMoved.current && target && !removedMediaIds.has(target)) {
      const next = [...mediaOrder];
      const from = next.indexOf(token);
      const to = next.indexOf(target);
      if (from >= 0 && to >= 0) {
        next.splice(to, 0, ...next.splice(from, 1));
        applyOrder(next, token);
      }
    }
    setDraggingMedia(null);
    setDragOverMedia(null);
  };
  const handleMediaKey = (
    event: KeyboardEvent<HTMLLIElement>,
    token: string,
  ) => {
    if (event.target !== event.currentTarget || removedMediaIds.has(token)) return;
    const direction =
      event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
    if (!direction) return;
    event.preventDefault();
    moveOrderItem(token, direction);
  };

  const handleRemove = async (item: ProjectMedia) => {
    if (
      !(await confirm(
        `Remove this image from ${item.is_main ? "the project (it is currently the main image)" : "the project"}?`,
        "Remove image",
      ))
    )
      return;
    const replacement = replacementFiles[item.id];
    if (replacement) releaseDraft(replacement);
    setReplacementFiles((current) => {
      const next = { ...current };
      delete next[item.id];
      return next;
    });
    removedMediaIdsRef.current.add(item.id);
    setRemovedMediaIds((current) => new Set(current).add(item.id));
    toast("success", "Image marked for removal. Save the project to apply it.");
  };

  const handleRestore = async (item: (typeof media)[number]) => {
    setBusy(true);
    try {
      const digest = await getMediaDigest(item);
      const stagedDrafts = [
        ...draftFiles,
        ...Object.entries(replacementFiles)
          .filter(([id]) => id !== item.id && !removedMediaIds.has(id))
          .map(([, draft]) => draft),
      ];
      if (
        stagedDrafts.some(
          (draft) => draft.file.size === Number(item.size_bytes) && draft.digest === digest,
        )
      ) {
        toast("error", "This file is already uploaded.");
        return;
      }
      setRemovedMediaIds((current) => {
        const next = new Set(current);
        next.delete(item.id);
        return next;
      });
      removedMediaIdsRef.current.delete(item.id);
      toast("success", "Image restored to the project draft.");
    } catch (restoreError) {
      toast(
        "error",
        restoreError instanceof Error
          ? restoreError.message
          : "Could not verify this image before restoring it.",
      );
    } finally {
      setBusy(false);
    }
  };

  const activeOrder = mediaOrder.filter(
    (token) => token.startsWith("draft:") || !removedMediaIds.has(token),
  );
  const mainMediaToken = activeOrder[0];
  const orderedItems = mediaOrder
    .map((token) => {
      const draft = draftFiles.find((item) => item.token === token);
      if (draft)
        return {
          token,
          item: null,
          previewUrl: draft.previewUrl,
          isMain: token === mainMediaToken,
        };
      const item = media.find((current) => current.id === token);
      if (!item) return null;
      return {
        token,
        item,
        previewUrl: replacementFiles[item.id]?.previewUrl,
        removed: removedMediaIds.has(item.id),
        isMain: token === mainMediaToken,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
  const savedActiveOrder = media
    .filter((item) => !removedMediaIds.has(item.id))
    .map((item) => item.id);
  const intendedActiveOrder = mediaOrder.filter(
    (token) => !token.startsWith("draft:") && !removedMediaIds.has(token),
  );
  const hasPendingMediaChanges =
    draftFiles.length > 0 ||
    Object.keys(replacementFiles).length > 0 ||
    removedMediaIds.size > 0 ||
    savedActiveOrder.join("|") !== intendedActiveOrder.join("|");
  const saveMediaChanges = async (
    targetProjectId: string | null = projectId,
  ): Promise<boolean> => {
    const removedIds = [...removedMediaIds];
    const replacements = { ...replacementFiles };
    const additions = [...draftFiles].sort(
      (a, b) => mediaOrder.indexOf(a.token) - mediaOrder.indexOf(b.token),
    );
    let workingOrder = [...mediaOrder];
    if (!hasPendingMediaChanges) return true;
    if (!targetProjectId) {
      const message = "Save the project before saving its image changes.";
      setError(message);
      return false;
    }
    if (uploadingRef.current) return false;

    uploadingRef.current = true;
    setBusy(true);
    setError("");
    let committed = false;
    const warnings: string[] = [];
    try {
      for (const id of removedIds) {
        const item = media.find((current) => current.id === id);
        if (!item) continue;
        committed = true;
        const result = await removeProjectMedia(item);
        if (result.cleanupPending)
          warnings.push("A removed image file is waiting for storage cleanup.");
        if (result.cleanupWarning) warnings.push(result.cleanupWarning);
        removedMediaIdsRef.current.delete(id);
        mediaDigestCache.current.delete(item.storage_path);
        workingOrder = workingOrder.filter((token) => token !== id);
        setMediaOrder(workingOrder);
        invalidatePublicPortfolioCache();
        await refreshTargetMedia(targetProjectId);
        setMediaOrder(workingOrder);
        setRemovedMediaIds((current) => {
          const next = new Set(current);
          next.delete(id);
          return next;
        });
      }

      for (const [id, replacement] of Object.entries(replacements)) {
        if (removedIds.includes(id)) continue;
        const item = media.find((current) => current.id === id);
        if (!item) continue;
        const result = await replaceProjectMedia(
          item,
          replacement.file,
          imageAltText(projectName, Math.max(1, workingOrder.indexOf(id) + 1)),
        );
        committed = true;
        mediaDigestCache.current.delete(item.storage_path);
        releaseDraft(replacement);
        setReplacementFiles((current) => {
          if (current[id]?.token !== replacement.token) return current;
          const next = { ...current };
          delete next[id];
          return next;
        });
        if (result.cleanupPending)
          warnings.push("An old image is waiting for storage cleanup.");
        if (result.cleanupWarning) warnings.push(result.cleanupWarning);
        invalidatePublicPortfolioCache();
        await refreshTargetMedia(targetProjectId);
        setMediaOrder(workingOrder);
      }

      for (const draft of additions) {
        if (!workingOrder.includes(draft.token)) continue;
        const uploaded = await uploadProjectMedia(
          targetProjectId,
          draft.file,
          imageAltText(
            projectName,
            Math.max(1, workingOrder.indexOf(draft.token) + 1),
          ),
        );
        committed = true;
        workingOrder = workingOrder.map((token) =>
          token === draft.token ? uploaded.id : token,
        );
        setMediaOrder(workingOrder);
        setDraftFiles((current) =>
          current.filter((item) => item.token !== draft.token),
        );
        releaseDraft(draft);
        if ("mainError" in uploaded)
          warnings.push(
            `Image uploaded, but the cover image could not be selected automatically. ${uploaded.mainError}`,
          );
        invalidatePublicPortfolioCache();
        await refreshTargetMedia(targetProjectId);
        setMediaOrder(workingOrder);
      }

      const persistedOrder = media
        .filter((item) => !removedIds.includes(item.id))
        .map((item) => item.id);
      if (
        workingOrder.length > 1 &&
        persistedOrder.join("|") !== workingOrder.join("|")
      ) {
        await reorderProjectMedia(targetProjectId, workingOrder);
        committed = true;
        setMediaOrderMessage("Project image order saved.");
        invalidatePublicPortfolioCache();
        await refreshTargetMedia(targetProjectId);
        setMediaOrder(workingOrder);
      }

      if (warnings.length) toast("error", warnings.join(" "));
      return true;
    } catch (saveError) {
      if (committed) {
        invalidatePublicPortfolioCache();
        try {
          await refreshTargetMedia(targetProjectId);
          setMediaOrder(workingOrder);
        } catch {
          // Keep the original save error visible; media can be reloaded separately.
        }
      }
      const message = saveError instanceof Error
        ? saveError.message
        : "Project image changes could not be saved.";
      setError(message);
      return false;
    } finally {
      uploadingRef.current = false;
      setBusy(false);
    }
  };
  const actionButton =
    "min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed";

  return (
    <fieldset className="admin-project-media grid gap-4 m-0 border-0 border-t border-solid border-border rounded-none px-0 pt-5 pb-0">
      <legend className="px-[0.35rem] font-mono font-semibold">
        Project images and GIFs
      </legend>
      {error && (
        <div
          className="p-4 border border-border rounded-[4px] text-error"
          role="alert"
        >
          <p className="mt-0 mb-3">{error}</p>
          {projectId &&
            !error.includes("waiting for a database migration") &&
            !busy &&
            !loading && (
              <button
                className={actionButton}
                type="button"
                onClick={() => void reload()}
              >
                Reload media
              </button>
            )}
        </div>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {mediaOrderMessage}
      </p>
      {hasPendingMediaChanges && (
        <p className="m-0 text-sm text-muted">
          Image changes are drafts. Save project to apply them.
        </p>
      )}
      {loading ? (
        <AdminMediaSkeleton />
      ) : mediaQuery.isError && !mediaQuery.data ? null : (
        <>
          {orderedItems.length === 0 && (
            <p className="m-0 border-t border-border py-4 text-muted">
              No images or GIFs have been added.
            </p>
          )}
          <MediaOrderList
            items={orderedItems}
            dragging={draggingMedia}
            dragOver={dragOverMedia}
            busy={busy}
            onPointerDown={startMediaDrag}
            onPointerMove={moveMediaDrag}
            onPointerUp={finishMediaDrag}
            onCancelDrag={() => {
              setDraggingMedia(null);
              setDragOverMedia(null);
            }}
            onKeyDown={handleMediaKey}
            onAddFiles={handleAddFiles}
            onReplace={handleReplace}
            onRemove={handleRemove}
            onRestore={handleRestore}
            onClearReplacement={handleClearReplacement}
            onRemoveDraft={handleRemoveDraft}
          />
        </>
      )}
      {cleanups.length > 0 && (
        <section
          className="admin-media-cleanup grid gap-2 p-[0.9rem] border border-border rounded-[4px] [&>h3]:m-0 [&>h3]:font-mono [&>h3]:text-base [&>h3]:leading-tight [&>p]:m-0 [&>p]:text-muted [&>ul]:grid [&>ul]:gap-2 [&>ul]:m-0 [&>ul]:p-0 [&>ul]:list-none [&_li]:flex [&_li]:flex-wrap [&_li]:items-center [&_li]:justify-between [&_li]:gap-2 [&_code]:wrap-anywhere"
          aria-labelledby={`media-cleanup-title-${projectId}`}
        >
          <h3
            className="font-mono font-medium leading-tight text-text"
            id={`media-cleanup-title-${projectId}`}
          >
            Storage cleanup needs retry
          </h3>
          <p className="m-0">
            These files are no longer used by the project. Retry removes them
            from Storage.
          </p>
          <ul>
            {cleanups.map((cleanup) => (
              <li key={cleanup.id}>
                <code>{cleanup.storage_path}</code>
                <button
                  className={actionButton}
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void perform(
                      () => retryProjectMediaCleanup(cleanup),
                      "Storage cleanup completed.",
                    )
                  }
                >
                  Retry cleanup
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </fieldset>
  );
}
