import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent, PointerEvent } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { supabase } from "../../lib/supabase.ts";
import {
  EMPTY_PROJECT,
  PROJECT_FIELDS,
  deleteReusableTechnology,
  getProjectEditorData,
  permanentlyDeleteProject,
  saveProject,
  saveProjectTechnologyOrder,
  validateProject,
} from "../../lib/project-admin.ts";
import type { ProjectFormValues } from "../../lib/project-admin.ts";
import type {
  ProjectField,
  Technology,
  TechnologyDeleteConfirmation,
} from "./project-types.ts";
import { ProjectMediaManager } from "./ProjectMediaManager.tsx";
import { AdminEditorSkeleton } from "../../shared/components/Skeletons.tsx";
import { invalidatePublicPortfolioCache } from "../../lib/public-content-cache.ts";
import { useConfirm, useToast } from "../../shared/components/Toast.tsx";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { adminQueryKeys } from "../shared/query-client.ts";
import { AdminIcon } from "../../shared/components/Icon.tsx";
import { ProjectFormField } from "./ProjectFormField.tsx";
import { useProjectDirtyState } from "./useProjectDirtyState.ts";
import { TechnologySelection } from "./TechnologySelection.tsx";
import { newTechnologyToken, projectState, removeTechnologyFromProjectState, technologyIdToken } from "./project-editor-state.ts";

export function AdminProjectEditor({ isNew = false }: { isNew?: boolean }) {
  const toast = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const { projectId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const editorCacheKey = isNew ? null : (projectId ?? null);
  const routeEditorKey = `${isNew ? "new" : (projectId ?? "missing")}`;
  const editorQuery = useQuery({
    queryKey: adminQueryKeys.projectEditor(editorCacheKey),
    queryFn: () => getProjectEditorData(editorCacheKey),
  });
  const initialEditorData = editorQuery.data;
  const [values, setValues] = useState<ProjectFormValues>(
    () => initialEditorData?.project ?? { ...EMPTY_PROJECT },
  );
  const [technologies, setTechnologies] = useState<Technology[]>(
    () => initialEditorData?.technologies ?? [],
  );
  const [technologyIds, setTechnologyIds] = useState<string[]>(
    () => initialEditorData?.selectedTechnologyIds ?? [],
  );
  const [technologyOrder, setTechnologyOrder] = useState<string[]>(() =>
    (initialEditorData?.selectedTechnologyIds ?? []).map(technologyIdToken),
  );
  const [draggingTechnology, setDraggingTechnology] = useState<{
    token: string;
    x: number;
    y: number;
    over: string | null;
  } | null>(null);
  const [technologyOrderMessage, setTechnologyOrderMessage] = useState("");
  const [newTechnologyName, setNewTechnologyName] = useState("");
  const [newTechnologyNames, setNewTechnologyNames] = useState<string[]>([]);
  const [fieldErrors, setFieldErrors] = useState<
    ReturnType<typeof validateProject>
  >({});
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    initialEditorData ? "ready" : "loading",
  );
  const loadedEditorKey = useRef<string | null>(
    initialEditorData ? routeEditorKey : null,
  );
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null);
  const pendingMediaSaveRef = useRef<
    ((id: string) => Promise<boolean>) | null
  >(null);
  const [error, setError] = useState("");
  const [deletingTechnologyId, setDeletingTechnologyId] = useState<
    string | null
  >(null);
  const [technologyDeleteConfirmation, setTechnologyDeleteConfirmation] =
    useState<TechnologyDeleteConfirmation | null>(null);
  const technologyDeleteDialogRef = useRef<HTMLDialogElement | null>(null);
  const technologyDragMoved = useRef(false);
  const technologyDragOrigin = useRef({ x: 0, y: 0 });
  const currentState = projectState(values, technologyIds, newTechnologyNames, technologyOrder);
  const { initialState, isDirty } = useProjectDirtyState({
    initialValue: initialEditorData ? projectState(initialEditorData.project, initialEditorData.selectedTechnologyIds, [], initialEditorData.selectedTechnologyIds.map(technologyIdToken)) : "",
    currentValue: currentState,
    emptyValue: projectState(EMPTY_PROJECT, [], [], []),
    isNew, createdProjectId, ready: loadState === "ready", saving, deleting, confirm,
  });

  useEffect(() => {
    if (loadedEditorKey.current !== routeEditorKey) setLoadState("loading");
    if (editorQuery.data && loadedEditorKey.current !== routeEditorKey) {
      const data = editorQuery.data;
      setValues(data.project);
      setTechnologies(data.technologies);
      setTechnologyIds(data.selectedTechnologyIds);
      setTechnologyOrder(data.selectedTechnologyIds.map(technologyIdToken));
      setNewTechnologyNames([]);
      initialState.current = projectState(
        data.project,
        data.selectedTechnologyIds,
        [],
        data.selectedTechnologyIds.map(technologyIdToken),
      );
      loadedEditorKey.current = routeEditorKey;
      setLoadState("ready");
      setError("");
    } else if (editorQuery.isError && !editorQuery.data) {
      setError(
        editorQuery.error instanceof Error
          ? editorQuery.error.message
          : "The project editor could not be loaded.",
      );
      setLoadState("error");
    }
  }, [
    editorQuery.data,
    editorQuery.error,
    editorQuery.isError,
    routeEditorKey,
  ]);

  useEffect(() => {
    if (
      technologyDeleteConfirmation &&
      !technologyDeleteDialogRef.current?.open
    ) {
      technologyDeleteDialogRef.current?.showModal();
    }
  }, [technologyDeleteConfirmation]);

  const updateField = (name: string, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: "" }));
  };

  const toggleTechnology = (id: string) => {
    const selected = technologyIds.includes(id);
    setTechnologyIds((current) =>
      selected ? current.filter((item) => item !== id) : [...current, id],
    );
    setTechnologyOrder((order) =>
      selected
        ? order.filter((token) => token !== technologyIdToken(id))
        : [...order, technologyIdToken(id)],
    );
  };

  const reorderTechnology = (fromToken: string, toToken: string) => {
    if (fromToken === toToken) return;
    const from = technologyOrder.indexOf(fromToken);
    const to = technologyOrder.indexOf(toToken);
    if (from < 0 || to < 0) return;
    const next = [...technologyOrder];
    next.splice(to, 0, ...next.splice(from, 1));
    setTechnologyOrder(next);
    const movedName =
      orderedTechnologyItems.find((item) => item.token === fromToken)?.name ??
      "Technology";
    setTechnologyOrderMessage(
      `${movedName} moved to position ${to + 1} of ${next.length}.`,
    );
  };

  const addTechnology = (event?: { preventDefault(): void }) => {
    event?.preventDefault();
    const name = newTechnologyName.trim();
    if (!name) return;
    const existing = technologies.find(
      (technology) =>
        technology.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
    );
    if (existing) {
      if (!technologyIds.includes(existing.id)) {
        setTechnologyIds((current) => [...current, existing.id]);
        setTechnologyOrder((order) => [
          ...order,
          technologyIdToken(existing.id),
        ]);
      }
    } else {
      if (
        !newTechnologyNames.some(
          (item) => item.toLocaleLowerCase() === name.toLocaleLowerCase(),
        )
      ) {
        setNewTechnologyNames((current) => [...current, name]);
        setTechnologyOrder((order) => [...order, newTechnologyToken(name)]);
      }
    }
    setNewTechnologyName("");
  };

  const handleDeleteTechnology = async (technology: Technology) => {
    setDeletingTechnologyId(technology.id);
    setError("");
    try {
      const result = await deleteReusableTechnology(technology.id);
      if (result.requires_confirmation) {
        setTechnologyDeleteConfirmation({
          technology,
          projectCount: result.project_count ?? 0,
        });
        return;
      }
      if (result.not_found) {
        toast("error", `${technology.name} was already removed.`);
        return;
      }
      finishTechnologyDeletion(technology, result);
    } catch (deleteError) {
      toast(
        "error",
        deleteError instanceof Error
          ? deleteError.message
          : `Could not delete ${technology.name}.`,
      );
    } finally {
      setDeletingTechnologyId(null);
    }
  };

  const finishTechnologyDeletion = (
    technology: Technology,
    result: Awaited<ReturnType<typeof deleteReusableTechnology>>,
  ) => {
    void queryClient.invalidateQueries({
      queryKey: ["admin", "project-editor"],
    });
    setTechnologies((current) =>
      current.filter((item) => item.id !== technology.id),
    );
    setTechnologyIds((current) => current.filter((id) => id !== technology.id));
    setTechnologyOrder((current) =>
      current.filter((token) => token !== technologyIdToken(technology.id)),
    );
    setNewTechnologyNames((current) =>
      current.filter((name) => name !== technology.name),
    );
    initialState.current = removeTechnologyFromProjectState(
      initialState.current,
      technology.id,
    );
    const count = result.project_count ?? 0;
    toast(
      "success",
      count > 0
        ? `${technology.name} removed from ${count} ${count === 1 ? "project" : "projects"} and the shared list.`
        : `${technology.name} deleted from reusable technologies.`,
    );
  };

  const cancelTechnologyDeletion = () => {
    technologyDeleteDialogRef.current?.close("cancelled");
    setTechnologyDeleteConfirmation(null);
  };

  const confirmTechnologyDeletion = async () => {
    if (!technologyDeleteConfirmation) return;
    const { technology, projectCount } = technologyDeleteConfirmation;
    setDeletingTechnologyId(technology.id);
    try {
      const result = await deleteReusableTechnology(
        technology.id,
        projectCount,
      );
      if (result.requires_confirmation) {
        setTechnologyDeleteConfirmation({
          technology,
          projectCount: result.project_count ?? 0,
        });
        return;
      }
      if (result.not_found) {
        toast("error", `${technology.name} was already removed.`);
        cancelTechnologyDeletion();
        return;
      }
      finishTechnologyDeletion(technology, result);
      technologyDeleteDialogRef.current?.close("deleted");
      setTechnologyDeleteConfirmation(null);
    } catch (deleteError) {
      toast(
        "error",
        deleteError instanceof Error
          ? deleteError.message
          : `Could not delete ${technology.name}. Try again.`,
      );
    } finally {
      setDeletingTechnologyId(null);
    }
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const errors = validateProject(values);
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      document.getElementById(Object.keys(errors)[0])?.focus();
      return;
    }
    setSaving(true);
    setError("");
    const isCreating = isNew && !createdProjectId;
    const targetProjectId = createdProjectId ?? projectId ?? null;
    let projectSaved = false;
    try {
      const savedId = await saveProject(
        isCreating ? null : targetProjectId,
        values,
        technologyIds,
        newTechnologyNames,
      );
      projectSaved = true;
      if (isCreating) setCreatedProjectId(savedId);
      await saveProjectTechnologyOrder(
        savedId,
        technologyOrder,
        newTechnologyNames,
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.projects }),
        queryClient.invalidateQueries({
          queryKey: ["admin", "project-editor"],
        }),
      ]);
      if (
        pendingMediaSaveRef.current &&
        !(await pendingMediaSaveRef.current(savedId))
      ) {
        toast(
          "error",
          "Project details saved, but some image changes remain in the draft. Review the image section and save again.",
        );
        return;
      }
      initialState.current = currentState;
      try {
        const savedData = await queryClient.fetchQuery({
          queryKey: adminQueryKeys.projectEditor(savedId),
          queryFn: () => getProjectEditorData(savedId),
        });
        setValues(savedData.project);
        setTechnologies(savedData.technologies);
        setTechnologyIds(savedData.selectedTechnologyIds);
        setTechnologyOrder(
          savedData.selectedTechnologyIds.map(technologyIdToken),
        );
        setNewTechnologyNames([]);
        initialState.current = projectState(
          savedData.project,
          savedData.selectedTechnologyIds,
          [],
          savedData.selectedTechnologyIds.map(technologyIdToken),
        );
      } catch {
        toast(
          "error",
          "Project saved. Reload this page to refresh its technology list.",
        );
      }
      toast("success", "Project saved.");
      if (isNew) navigate(`/admin/projects/${savedId}`, { replace: true });
      else navigate(location.pathname, { replace: true });
    } catch (saveError) {
      toast(
        "error",
        projectSaved
          ? `Project saved, but a follow-up change failed. Your edits are still here. ${saveError instanceof Error ? saveError.message : "Try saving again."}`
          : (saveError instanceof Error ? saveError.message : null) ||
              "The project could not be saved. Your changes are still here.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const targetProjectId = createdProjectId ?? projectId ?? null;
    if (!targetProjectId) return;
    if (
      !(await confirm(
        `Permanently delete “${values.name}” and all its stored files? This cannot be undone.`,
      ))
    )
      return;
    setDeleting(true);
    setError("");
    try {
      await permanentlyDeleteProject(targetProjectId);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.projects }),
        queryClient.removeQueries({
          queryKey: adminQueryKeys.projectEditor(targetProjectId),
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin", "project-media", targetProjectId],
        }),
      ]);
      toast("success", "Project deleted.");
      navigate("/admin/projects", { replace: true });
    } catch (deleteError) {
      toast(
        "error",
        (deleteError instanceof Error ? deleteError.message : null) ||
          "The project could not be completely deleted. Retry to finish.",
      );
      setDeleting(false);
    }
  };

  const hasSavedProject = !isNew || Boolean(createdProjectId);
  const renderProjectField = (field: ProjectField | undefined) =>
    field ? (
      <ProjectFormField
        field={field}
        values={values}
        fieldErrors={fieldErrors}
        updateField={updateField}
      />
    ) : null;
  const orderedTechnologyItems = technologyOrder
    .map((token) => {
      if (token.startsWith("technology:")) {
        const technology = technologies.find(
          (item) => item.id === token.slice("technology:".length),
        );
        return technology ? { token, name: technology.name, technology } : null;
      }
      const name = token.slice("new:".length);
      return newTechnologyNames.includes(name)
        ? { token, name, technology: null }
        : null;
    })
    .filter(
      (
        item,
      ): item is {
        token: string;
        name: string;
        technology: Technology | null;
      } => Boolean(item),
    );
  const availableTechnologies = technologies.filter(
    (technology) => !technologyIds.includes(technology.id),
  );
  const startTechnologyDrag = (
    event: PointerEvent<HTMLDivElement>,
    token: string,
  ) => {
    if ((event.target as HTMLElement).closest("button, input")) return;
    technologyDragMoved.current = false;
    technologyDragOrigin.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDraggingTechnology({
      token,
      x: event.clientX,
      y: event.clientY,
      over: token,
    });
  };
  const moveTechnologyDrag = (
    event: PointerEvent<HTMLDivElement>,
    token: string,
  ) => {
    if (!draggingTechnology || draggingTechnology.token !== token) return;
    const moved =
      Math.hypot(
        event.clientX - technologyDragOrigin.current.x,
        event.clientY - technologyDragOrigin.current.y,
      ) > 5;
    if (moved) technologyDragMoved.current = true;
    const target =
      document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>("[data-technology-token]")?.dataset
        .technologyToken ?? null;
    setDraggingTechnology((current) =>
      current && current.token === token
        ? { ...current, x: event.clientX, y: event.clientY, over: target }
        : current,
    );
  };
  const finishTechnologyDrag = (
    event: PointerEvent<HTMLDivElement>,
    token: string,
  ) => {
    if (!draggingTechnology || draggingTechnology.token !== token) return;
    const target = document
      .elementFromPoint(event.clientX, event.clientY)
      ?.closest<HTMLElement>("[data-technology-token]")
      ?.dataset.technologyToken;
    if (technologyDragMoved.current && target) reorderTechnology(token, target);
    setDraggingTechnology(null);
  };
  const handleTechnologyKey = (
    event: KeyboardEvent<HTMLDivElement>,
    token: string,
  ) => {
    if (event.target !== event.currentTarget) return;
    const index = technologyOrder.indexOf(token);
    const target =
      event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? index - 1
        : event.key === "ArrowRight" || event.key === "ArrowDown"
          ? index + 1
          : index;
    if (target < 0 || target >= technologyOrder.length || target === index)
      return;
    event.preventDefault();
    reorderTechnology(token, technologyOrder[target]);
  };
  const technologyChip = (
    token: string,
    name: string,
    technology: Technology | null,
  ) => (
    <div
      className={`inline-flex min-h-[44px] touch-none items-center gap-2 rounded-[4px] border ${draggingTechnology?.token === token ? "border-accent opacity-60" : draggingTechnology?.over === token ? "border-accent ring-2 ring-accent/40" : technology ? "border-border" : "border-accent text-accent"} bg-surface pl-[0.65rem] pr-[0.35rem] cursor-grab active:cursor-grabbing`}
      key={token}
      role="listitem"
      data-technology-token={token}
      onPointerDown={(event) => startTechnologyDrag(event, token)}
      onPointerMove={(event) => moveTechnologyDrag(event, token)}
      onPointerUp={(event) => finishTechnologyDrag(event, token)}
      onPointerCancel={() => setDraggingTechnology(null)}
      onClick={(event) => {
        if (technologyDragMoved.current) {
          event.preventDefault();
          event.stopPropagation();
          technologyDragMoved.current = false;
        }
      }}
      onKeyDown={(event) => handleTechnologyKey(event, token)}
      tabIndex={0}
      aria-label={`${name}, reorder with arrow keys`}
    >
      {technology ? (
        <label className="inline-flex min-h-[42px] items-center gap-2 cursor-pointer">
          <input
            className="h-4 w-4 accent-accent focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            type="checkbox"
            checked
            onChange={() => toggleTechnology(technology.id)}
          />
          <span>{name}</span>
        </label>
      ) : (
        <span>{name}</span>
      )}
      {technology ? (
        <button
          className="group inline-grid h-11 w-11 flex-none place-items-center rounded-[4px] border-0 bg-transparent p-0 text-muted text-xl leading-none cursor-pointer hover:text-error focus-visible:text-error disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
          type="button"
          aria-label={`Delete technology ${technology.name}`}
          title={`Delete ${technology.name}`}
          disabled={deletingTechnologyId !== null}
          onClick={() => handleDeleteTechnology(technology)}
        >
          <AdminIcon name="close" className="size-3 opacity-60 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
        </button>
      ) : (
        <button
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border-0 bg-transparent px-[0.35rem] py-[0.2rem] text-inherit underline cursor-pointer focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
          type="button"
          onClick={() => {
            setNewTechnologyNames((current) =>
              current.filter((item) => item !== name),
            );
            setTechnologyOrder((current) =>
              current.filter((item) => item !== token),
            );
          }}
          aria-label={`Remove ${name}`}
        >
          <AdminIcon name="close" />
        </button>
      )}
    </div>
  );
  return (
    <>
      {draggingTechnology && (
        <span
          className="pointer-events-none fixed z-50 rounded-[4px] border border-accent bg-surface px-3 py-2 text-accent shadow-lg"
          style={{
            left: draggingTechnology.x + 12,
            top: draggingTechnology.y + 12,
          }}
        >
          {
            orderedTechnologyItems.find(
              (item) => item.token === draggingTechnology.token,
            )?.name
          }
        </span>
      )}
      <p className="sr-only" role="status" aria-live="polite">
        {technologyOrderMessage}
      </p>
      {loadState === "loading" ? (
        <AdminEditorSkeleton />
      ) : loadState === "error" ? (
        <div
          className="p-4 border border-border rounded-[4px] text-error"
          role="alert"
        >
          <p className="mt-0 mb-3">{error}</p>
          <button
            className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            type="button"
            onClick={() => {
              setError("");
              void editorQuery.refetch();
            }}
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          {error && (
            <p className="text-error mt-0 mb-4" role="alert">
              {error}
            </p>
          )}
          {editorQuery.isError && editorQuery.data && (
            <p className="text-error mt-0 mb-4" role="status">
              Could not refresh project data.{" "}
              <button
                className="border-0 bg-transparent p-0 font-mono text-accent underline cursor-pointer"
                type="button"
                onClick={() => void editorQuery.refetch()}
              >
                Retry refresh
              </button>
            </p>
          )}
          <form
            className="grid max-w-[64rem] gap-6 rounded-[4px] border border-border bg-surface p-[clamp(1rem,3vw,1.5rem)]"
            onSubmit={handleSave}
            noValidate
          >
            <Link
              className="inline-flex min-h-11 w-fit items-center gap-0 font-mono font-semibold text-accent underline-offset-[0.2em] no-underline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
              to="/admin/projects"
              aria-label="Back to projects"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
              >
                <path
                  d="m15 18-6-6 6-6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Back</span>
            </Link>
            <div className="grid grid-cols-2 gap-4 max-[639px]:grid-cols-1">
              <div className="col-span-full grid grid-cols-2 items-stretch gap-4 max-[800px]:grid-cols-1">
                <div className="grid min-w-0 content-start gap-4">
                  {renderProjectField(
                    PROJECT_FIELDS.find(([name]) => name === "name"),
                  )}
                  {renderProjectField(
                    PROJECT_FIELDS.find(
                      ([name]) => name === "short_description",
                    ),
                  )}
                  {renderProjectField(
                    PROJECT_FIELDS.find(([name]) => name === "status"),
                  )}
                  {renderProjectField(
                    PROJECT_FIELDS.find(([name]) => name === "live_demo_url"),
                  )}
                  {renderProjectField(
                    PROJECT_FIELDS.find(([name]) => name === "repository_url"),
                  )}
                </div>
                <TechnologySelection
                  technologies={technologies}
                  selectedItems={orderedTechnologyItems}
                  availableTechnologies={availableTechnologies}
                  newTechnologyName={newTechnologyName}
                  deletingTechnologyId={deletingTechnologyId}
                  renderTechnology={({ token, name, technology }) => technologyChip(token, name, technology)}
                  onToggle={toggleTechnology}
                  onDelete={handleDeleteTechnology}
                  onNewTechnologyNameChange={setNewTechnologyName}
                  onAdd={() => addTechnology()}
                />
              </div>
              {renderProjectField(
                PROJECT_FIELDS.find(([name]) => name === "key_features"),
              )}
            </div>
            <ProjectMediaManager
              projectId={
                createdProjectId ?? (isNew ? null : (projectId ?? null))
              }
              onRegisterPendingSave={(
                save: ((id: string) => Promise<boolean>) | null,
              ) => {
                pendingMediaSaveRef.current = save;
              }}
            />
            <div className="flex flex-wrap gap-3">
              <button
                className="inline-flex min-h-[44px] mt-0 items-center justify-center whitespace-nowrap px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer bg-accent text-on-accent hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                type="submit"
                disabled={saving || deleting}
              >
                {saving ? "Saving…" : "Save project"}
              </button>
              {hasSavedProject && (
                <button
                  className="inline-flex min-h-[44px] mt-0 items-center justify-center whitespace-nowrap gap-2 px-4 py-[0.55rem] border border-error rounded-[4px] font-mono cursor-pointer text-error bg-transparent hover:bg-[color-mix(in_srgb,var(--color-error)_14%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
                  type="button"
                  disabled={saving || deleting}
                  onClick={handleDelete}
                >
                  {deleting ? "Deleting…" : "Delete Project"}
                </button>
              )}
            </div>
          </form>
        </>
      )}
      {technologyDeleteConfirmation && (
        <dialog
          className="w-[min(calc(100%_-_2rem),28rem)] max-w-none p-5 border border-border rounded-[4px] bg-surface text-text shadow-[0_1rem_3rem_rgb(0_0_0_/_35%)] [&::backdrop]:bg-[rgb(0_0_0_/_68%)] [&>h2]:m-0 [&>h2]:mb-3 [&>h2]:font-mono [&>h2]:text-[1.15rem] [&>h2]:leading-normal [&>p]:m-0 [&>p]:text-muted [&>p]:leading-[1.6] [&>p[role=alert]]:mt-3 [&>p[role=alert]]:text-error"
          ref={technologyDeleteDialogRef}
          aria-labelledby="technology-delete-title"
          aria-describedby="technology-delete-description"
          onCancel={(event) => {
            event.preventDefault();
            cancelTechnologyDeletion();
          }}
          onClose={(event) => {
            if (event.currentTarget.returnValue === "deleted") {
              document.getElementById("new-technology")?.focus();
            }
          }}
        >
          <h2
            className="font-mono font-medium leading-normal text-text"
            id="technology-delete-title"
          >
            Delete {technologyDeleteConfirmation.technology.name}?
          </h2>
          <p id="technology-delete-description">
            This technology is used by{" "}
            {technologyDeleteConfirmation.projectCount}{" "}
            {technologyDeleteConfirmation.projectCount === 1
              ? "project"
              : "projects"}
            . Deleting it will also remove it from{" "}
            {technologyDeleteConfirmation.projectCount === 1
              ? "that project"
              : "those projects"}
            .
          </p>
          <div className="flex flex-wrap justify-end gap-2 mt-5">
            <button
              className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
              type="button"
              disabled={deletingTechnologyId !== null}
              onClick={cancelTechnologyDeletion}
            >
              Cancel
            </button>
            <button
              className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-error bg-transparent hover:bg-[color-mix(in_srgb,var(--color-error)_14%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
              type="button"
              disabled={deletingTechnologyId !== null}
              onClick={confirmTechnologyDeletion}
            >
              {deletingTechnologyId ? "Deleting…" : "Delete technology"}
            </button>
          </div>
        </dialog>
      )}
    </>
  );
}
