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
} from "../lib/project-media-admin.ts";
import type { ProjectMedia } from "../lib/project-media-admin.ts";
import { invalidatePublicPortfolioCache } from "../lib/public-content-cache.ts";
import { useConfirm, useToast } from "../toast.tsx";
import { AdminMediaSkeleton } from "../skeletons.tsx";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { adminQueryKeys } from "./query-client.ts";
import { AdminIcon } from "./admin-icon.tsx";

function fileSize(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type ProjectMediaManagerProps = {
  projectId: string | null;
  onRegisterPendingUpload?: (
    upload: ((id: string) => Promise<boolean>) | null,
  ) => void;
};

const pendingMediaToken = "pending-media";

export function ProjectMediaManager({
  projectId,
  onRegisterPendingUpload,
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
  const [newFile, setNewFile] = useState<File | null>(null);
  const [mediaOrder, setMediaOrder] = useState<string[]>([]);
  const [retryOrderIds, setRetryOrderIds] = useState<string[] | null>(null);
  const [draggingMedia, setDraggingMedia] = useState<string | null>(null);
  const [dragOverMedia, setDragOverMedia] = useState<string | null>(null);
  const [mediaOrderMessage, setMediaOrderMessage] = useState("");
  const dragMediaMoved = useRef(false);
  const loading = Boolean(projectId) && mediaQuery.isPending;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const uploadingRef = useRef(false);
  const [newFilePreview, setNewFilePreview] = useState("");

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
    setMediaOrder((current) => {
      const retained = current.filter((token) =>
        token === pendingMediaToken ? Boolean(newFile) : available.has(token),
      );
      const present = new Set(retained);
      const added = media
        .map((item) => item.id)
        .filter((id) => !present.has(id));
      if (newFile && !present.has(pendingMediaToken))
        retained.push(pendingMediaToken);
      return [
        ...retained.filter((token) => token !== pendingMediaToken),
        ...added,
        ...(newFile ? [pendingMediaToken] : []),
      ];
    });
  }, [media, newFile]);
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
    onRegisterPendingUpload?.(saveMediaChanges);
    return () => onRegisterPendingUpload?.(null);
  });
  useEffect(() => {
    if (!newFile) {
      setNewFilePreview("");
      return undefined;
    }
    const previewUrl = URL.createObjectURL(newFile);
    setNewFilePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [newFile]);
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

  const handleNewFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setNewFile(file);
    setMediaOrder((current) =>
      file
        ? [
            ...current.filter((token) => token !== pendingMediaToken),
            pendingMediaToken,
          ]
        : current.filter((token) => token !== pendingMediaToken),
    );
    setError(file ? validateProjectMediaFile(file) : "");
  };

  const clearSelection = () => {
    setNewFile(null);
    setMediaOrder((current) =>
      current.filter((token) => token !== pendingMediaToken),
    );
    setError("");
    const input = document.getElementById(`project-media-upload-${projectId}`);
    if (input instanceof HTMLInputElement) input.value = "";
  };

  const persistOrder = async (targetProjectId: string, ids: string[]) => {
    if (ids.length < 2) {
      setRetryOrderIds(null);
      return true;
    }
    const saved = await perform(
      () => reorderProjectMedia(targetProjectId, ids),
      "Image order saved.",
    );
    if (saved === null) {
      setRetryOrderIds(ids);
      return false;
    }
    setRetryOrderIds(null);
    return true;
  };

  const upload = async (
    file: File | null = newFile,
    targetProjectId: string | null = projectId,
  ): Promise<boolean> => {
    if (!file || uploadingRef.current) return false;
    if (!targetProjectId) {
      setError("Save the project before uploading its image.");
      return false;
    }
    const validationError = validateProjectMediaFile(file);
    if (validationError) {
      setError(validationError);
      return false;
    }
    const autoAltText =
      file.name
        .replace(/\.[^.]+$/, "")
        .replace(/[_-]+/g, " ")
        .trim() || "Project image";
    uploadingRef.current = true;
    const result = await perform(
      () => uploadProjectMedia(targetProjectId, file, autoAltText),
      (item) =>
        "mainError" in item
          ? `Image uploaded, but the cover image could not be selected automatically. ${item.mainError}`
          : "Image uploaded and saved.",
    );
    if (result) {
      const desiredIds = mediaOrder
        .map((token) => (token === pendingMediaToken ? result.id : token))
        .filter((id): id is string => id !== pendingMediaToken);
      setRetryOrderIds(desiredIds);
      setNewFile(null);
      const input = document.getElementById(
        `project-media-upload-${projectId}`,
      );
      if (input instanceof HTMLInputElement) input.value = "";
      if (desiredIds.length > 1) {
        const orderSaved = await persistOrder(targetProjectId, desiredIds);
        if (!orderSaved) {
          uploadingRef.current = false;
          return false;
        }
      } else setRetryOrderIds(null);
    }
    uploadingRef.current = false;
    return Boolean(result);
  };

  const saveMediaChanges = async (
    targetProjectId: string | null = projectId,
  ): Promise<boolean> => {
    if (retryOrderIds?.length && targetProjectId) {
      const orderSaved = await persistOrder(targetProjectId, retryOrderIds);
      if (!orderSaved) return false;
    }
    if (newFile) {
      const uploaded = await upload(newFile, targetProjectId);
      if (!uploaded) return false;
    }
    return true;
  };

  const applyOrder = (next: string[], movedToken: string) => {
    setMediaOrder(next);
    setMediaOrderMessage(
      `Image moved to position ${next.indexOf(movedToken) + 1} of ${next.length}.`,
    );
    if (!projectId || newFile) return;
    void persistOrder(
      projectId,
      next.filter((token) => token !== pendingMediaToken),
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
    if (target && target !== token) dragMediaMoved.current = true;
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
    if (dragMediaMoved.current && target) {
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
    if (event.target !== event.currentTarget) return;
    const direction =
      event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
    if (!direction) return;
    event.preventDefault();
    moveOrderItem(token, direction);
  };

  const handleReplace = (
    item: ProjectMedia,
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const validationError = validateProjectMediaFile(file);
    if (validationError) {
      setError(validationError);
      return;
    }
    void perform(
      () => replaceProjectMedia(item, file),
      (result) =>
        result.cleanupPending
          ? "Replacement saved. The old file could not be removed yet; retry cleanup below."
          : "Image replaced.",
    );
  };

  const handleRemove = async (item: ProjectMedia) => {
    if (
      !(await confirm(
        `Remove this image from ${item.is_main ? "the project (it is currently the main image)" : "the project"}?`,
        "Remove image",
      ))
    )
      return;
    setMediaOrder((current) => current.filter((token) => token !== item.id));
    void perform(() => removeProjectMedia(item), "Image removed.");
  };

  const orderedItems = mediaOrder
    .map((token) =>
      token === pendingMediaToken
        ? newFile
          ? { token, item: null }
          : null
        : media.find((item) => item.id === token)
          ? { token, item: media.find((item) => item.id === token)! }
          : null,
    )
    .filter(
      (item): item is { token: string; item: (typeof media)[number] | null } =>
        Boolean(item),
    );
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
      {loading ? (
        <AdminMediaSkeleton />
      ) : mediaQuery.isError &&
        !mediaQuery.data ? null : orderedItems.length === 0 ? (
        <p className="m-0 border-t border-border py-4 text-muted">
          No images or GIFs have been added.
        </p>
      ) : (
        <ol
          className="admin-media-list grid list-none grid-cols-3 items-start gap-4 m-0 p-0 max-[640px]:grid-cols-1"
          aria-label="Project media order"
        >
          {orderedItems.map(({ token, item }, index) => (
            <li
              className={`admin-media-item grid content-start gap-3 rounded-[4px] border p-3 touch-none cursor-grab active:cursor-grabbing ${draggingMedia === token ? "border-accent opacity-60" : dragOverMedia === token ? "border-accent ring-2 ring-accent/40" : "border-border"}`}
              key={token}
              data-media-order-token={token}
              tabIndex={0}
              aria-label={`Image ${index + 1} of ${orderedItems.length}; drag to reorder or use the up and down arrow keys`}
              onPointerDown={(event) => startMediaDrag(event, token)}
              onPointerMove={(event) => moveMediaDrag(event, token)}
              onPointerUp={(event) => finishMediaDrag(event, token)}
              onPointerCancel={() => {
                setDraggingMedia(null);
                setDragOverMedia(null);
              }}
              onKeyDown={(event) => handleMediaKey(event, token)}
            >
              {item ? (
                <img
                  className="admin-media-preview block w-full aspect-[4/3] border border-border rounded-[4px] bg-surface object-contain"
                  src={item.url}
                  alt=""
                  draggable={false}
                />
              ) : (
                <figure className="grid gap-2 w-full m-0">
                  <img
                    className="block w-full aspect-[4/3] border border-border rounded-[4px] bg-surface object-contain"
                    src={newFilePreview}
                    alt=""
                    draggable={false}
                  />
                  <figcaption className="text-muted text-[0.85rem]">
                    New image{index === 0 ? " · Main image" : ""}
                  </figcaption>
                </figure>
              )}
              <div className="admin-media-details grid content-start gap-3 min-w-0">
                {item && (
                  <p className="m-0 text-muted text-[0.85rem]">
                    {item.media_type === "gif" ? "GIF" : "Still image"} ·{" "}
                    {fileSize(Number(item.size_bytes))}
                    {index === 0 ? " · Main image" : ""}
                  </p>
                )}
                <div className="admin-media-actions flex flex-wrap items-center gap-2">
                  {item && (
                    <label
                      className="relative inline-grid h-11 w-11 place-items-center rounded-[4px] border border-accent text-accent cursor-pointer hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-within:outline-2 focus-within:outline-accent focus-within:outline-offset-[3px]"
                      title="Replace image"
                    >
                      <AdminIcon name="replace" />
                      <input
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        disabled={busy}
                        onChange={(event) => handleReplace(item, event)}
                        aria-label={`Replace image ${index + 1}`}
                      />
                    </label>
                  )}
                  {item && (
                    <button
                      className="grid h-11 w-11 place-items-center rounded-[4px] border border-accent bg-transparent text-error cursor-pointer hover:bg-[color-mix(in_srgb,var(--color-error)_14%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
                      type="button"
                      aria-label="Remove image"
                      title="Remove image"
                      disabled={busy}
                      onClick={() => void handleRemove(item)}
                    >
                      <AdminIcon name="trash" />
                    </button>
                  )}
                  {!item && (
                    <button
                      className="grid h-11 w-11 place-items-center rounded-[4px] border border-accent bg-transparent text-error cursor-pointer hover:bg-[color-mix(in_srgb,var(--color-error)_14%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
                      type="button"
                      aria-label="Remove pending image"
                      title="Remove pending image"
                      disabled={busy}
                      onClick={clearSelection}
                    >
                      <AdminIcon name="trash" />
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      <div className="admin-media-upload grid justify-items-start gap-2 max-w-[36rem] pt-[0.9rem] border-t border-border [&>label:not(.admin-media-main-choice)]:font-mono [&>label:not(.admin-media-main-choice)]:text-[0.9rem] [&>input:not([type=file])]:w-full [&>input:not([type=file])]:min-w-0 [&>input:not([type=file])]:min-h-[44px] [&>input:not([type=file])]:px-[0.7rem] [&>input:not([type=file])]:py-[0.6rem] [&>input:not([type=file])]:border [&>input:not([type=file])]:border-control-border [&>input:not([type=file])]:rounded-[4px] [&>input:not([type=file])]:bg-surface [&>input:not([type=file])]:text-text [&>input:not([type=file])]:[font:inherit] [&>input[type=file]]:w-full [&>input[type=file]]:min-w-0 [&>input[type=file]]:min-h-[44px] [&>input[type=file]]:p-[0.35rem] [&>input[type=file]]:border [&>input[type=file]]:border-control-border [&>input[type=file]]:rounded-[4px] [&>input[type=file]]:bg-surface [&>input[type=file]]:[font:inherit] [&>input[type=file]:disabled]:opacity-60 [&>input[type=file]:disabled]:cursor-not-allowed [&>input[type=file]::file-selector-button]:min-h-[34px] [&>input[type=file]::file-selector-button]:mr-[0.65rem] [&>input[type=file]::file-selector-button]:px-[0.7rem] [&>input[type=file]::file-selector-button]:py-[0.35rem] [&>input[type=file]::file-selector-button]:border [&>input[type=file]::file-selector-button]:border-border [&>input[type=file]::file-selector-button]:rounded-[3px] [&>input[type=file]::file-selector-button]:bg-surface-subtle [&>input[type=file]::file-selector-button]:text-text [&>input[type=file]::file-selector-button]:[font:inherit] [&>input[type=file]::file-selector-button]:cursor-pointer">
        <h3 className="font-mono font-medium leading-[1.25] text-text">
          Upload an image
        </h3>
        <input
          className="focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
          id={`project-media-upload-${projectId}`}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          onChange={handleNewFile}
          disabled={busy}
        />
        {busy && (
          <p className="mt-0 mb-4" role="status" aria-live="polite">
            Saving media…
          </p>
        )}
      </div>
      {cleanups.length > 0 && (
        <section
          className="admin-media-cleanup grid gap-2 p-[0.9rem] border border-border rounded-[4px] [&>h3]:m-0 [&>h3]:font-mono [&>h3]:text-base [&>h3]:leading-[1.25] [&>p]:m-0 [&>p]:text-muted [&>ul]:grid [&>ul]:gap-2 [&>ul]:m-0 [&>ul]:p-0 [&>ul]:list-none [&_li]:flex [&_li]:flex-wrap [&_li]:items-center [&_li]:justify-between [&_li]:gap-2 [&_code]:[overflow-wrap:anywhere]"
          aria-labelledby={`media-cleanup-title-${projectId}`}
        >
          <h3
            className="font-mono font-medium leading-[1.25] text-text"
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
