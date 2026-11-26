import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent, PointerEvent } from "react";
import {
  Link,
  Outlet,
  useBlocker,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";
import { useAdminAuth } from "./auth-context.tsx";
import { supabase } from "../lib/supabase.ts";
import {
  EMPTY_PROJECT,
  PROJECT_FIELDS,
  deleteReusableTechnology,
  getProjectEditorData,
  permanentlyDeleteProject,
  saveProject,
  saveProjectTechnologyOrder,
  validateProject,
} from "../lib/project-admin.ts";
import type { ProjectFormValues } from "../lib/project-admin.ts";
import type { Tables } from "../types/database.types.ts";

type ProjectListItem = Pick<
  Tables<"projects">,
  "id" | "name" | "updated_at"
> & { sort_order?: number };
type Technology = Tables<"technologies">;
type TechnologyDeleteConfirmation = {
  technology: Technology;
  projectCount: number;
};
type ProjectField = (typeof PROJECT_FIELDS)[number];
import { ProjectMediaManager } from "./project-media-manager.tsx";
import { AdminEditorSkeleton, AdminProjectsSkeleton } from "../skeletons.tsx";
import { invalidatePublicPortfolioCache } from "../lib/public-content-cache.ts";
import { useConfirm, useToast } from "../toast.tsx";
import { CustomSelect } from "./custom-select.tsx";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { adminQueryKeys } from "./query-client.ts";
import { AdminIcon } from "./admin-icon.tsx";
import { MobileNavigation } from "../mobile-navigation.tsx";

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
});

function formatUpdatedAt(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown" : dateFormatter.format(date);
}

const adminSections = [
  { label: "Projects", to: "/admin/projects", id: "projects" },
  { label: "About", to: "/admin/profile", id: "profile" },
  { label: "Contact", to: "/admin/contact", id: "contact" },
] as const;

export function AdminLayout() {
  const { signOut } = useAdminAuth();
  const [signingOut, setSigningOut] = useState(false);
  const location = useLocation();
  const routeParts = location.pathname.split("/").filter(Boolean).slice(1);
  const activeSection =
    routeParts[0] === "profile"
      ? "profile"
      : routeParts[0] === "contact"
        ? "contact"
        : "projects";
  const title =
    routeParts[0] === "profile"
      ? "Profile"
      : routeParts[0] === "contact"
        ? routeParts.length > 1
          ? "Message"
          : "Contact"
        : routeParts[1] === "new"
          ? "Add project"
          : routeParts.length > 1
            ? "Edit project"
            : "Projects";

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOut();
    setSigningOut(false);
  };

  return (
    <div className="mx-auto grid w-[min(calc(100%_-_2rem),92rem)] grid-cols-[11rem_minmax(0,1fr)] gap-6 max-[1023px]:grid-cols-1 max-[1023px]:gap-0">
      <MobileNavigation brandTo="/admin/projects" brandLabel="Administrator projects home" items={adminSections} activeId={activeSection} resetKey={location.key} extraAction={(closeMenu) => <div className="mt-3 border-t border-border pt-3"><button type="button" disabled={signingOut} onClick={() => { closeMenu(); void handleSignOut(); }} className="min-h-11 rounded-[4px] border border-border bg-surface px-4 font-mono text-muted hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-4 disabled:cursor-not-allowed">{signingOut ? "Signing out…" : "Sign out"}</button></div>} />
      <aside className="fixed top-4 left-[max(1rem,calc((100vw_-_92rem)/2))] flex h-[calc(100vh_-_2rem)] w-44 flex-col items-stretch gap-4 border-r border-border py-4 pr-4 max-[1023px]:hidden">
        <Link
            className="inline-flex items-center gap-3 font-mono font-bold text-text no-underline whitespace-nowrap max-[1023px]:min-h-11 max-[1023px]:px-2 max-[1023px]:py-1 underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            to="/admin/projects"
            aria-label="Administrator projects home"
          >
            <span>Administrator</span>
          </Link>
        <nav
            className="grid content-start gap-1 max-[1023px]:grid-cols-1 max-[1023px]:gap-0"
            aria-label="Administrator navigation"
          >
            {adminSections.map((section) => (
              <Link
                className={`flex min-h-11 items-center border-l-[3px] border-l-transparent px-3 text-muted no-underline hover:border-l-accent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] hover:text-accent max-[1023px]:min-h-12 max-[1023px]:border-l-0 max-[1023px]:border-b max-[1023px]:border-b-border max-[1023px]:px-2 max-[1023px]:hover:border-l-transparent max-[1023px]:hover:bg-transparent${activeSection === section.id ? " border-l-accent bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] text-accent max-[1023px]:border-b-accent max-[1023px]:bg-transparent" : ""} focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]`}
                to={section.to}
                key={section.id}
                aria-current={activeSection === section.id ? "page" : undefined}
              >
                {section.label}
              </Link>
            ))}
        </nav>
        <button
            className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] mt-auto max-[1023px]:mt-0 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
            type="button"
            disabled={signingOut}
            onClick={handleSignOut}
          >
            {signingOut ? "Signing out…" : "Sign out"}
        </button>
      </aside>
      <section
        className="col-start-2 min-w-0 py-3 pb-6 max-[1023px]:col-start-1 max-[639px]:pb-7"
        aria-labelledby="admin-page-title"
      >
        <div className="mb-5 flex items-end justify-between border-b border-border pb-3 max-[1023px]:items-center">
          <div>
            <h1
              className="font-mono font-medium leading-[1.25] text-text max-w-none mt-0 mb-0 text-[clamp(1.5rem,2.5vw,2rem)]"
              id="admin-page-title"
            >
              {title}
            </h1>
          </div>
        </div>
        <Outlet />
      </section>
    </div>
  );
}

export function AdminProjectsPage() {
  const toast = useToast();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const projectsQuery = useQuery({
    queryKey: adminQueryKeys.projects,
    queryFn: async (): Promise<ProjectListItem[]> => {
      if (!supabase) throw new Error("Supabase is not configured.");
      const { data, error } = await supabase
        .from("projects")
        .select("id, name, updated_at")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
  const projects = projectsQuery.data ?? null;
  const [search, setSearch] = useState("");
  const loadError = projectsQuery.isError && projects === null;
  const [busyId, setBusyId] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const loadProjects = async () => {
    await projectsQuery.refetch();
  };

  const visibleProjects = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return (projects ?? []).filter((project) =>
      project.name.toLocaleLowerCase().includes(query),
    );
  }, [projects, search]);
  const isFiltered = Boolean(search.trim());

  const persistOrder = async (
    nextProjects: ProjectListItem[],
    movedProjectId: string,
  ) => {
    if (!supabase) return;
    const db = supabase;
    setBusyId("ordering");
    const results = await Promise.all(
      nextProjects.map((project, index) =>
        db
          .from("projects")
          .update({ sort_order: index + 1 })
          .eq("id", project.id),
      ),
    );
    if (results.some(({ error }) => error)) {
      toast(
        "error",
        "The new order could not be fully saved. Reloaded the saved order; please try again.",
      );
      await loadProjects();
    } else {
      await queryClient.invalidateQueries({
        queryKey: adminQueryKeys.projects,
      });
      invalidatePublicPortfolioCache();
      const movedIndex = nextProjects.findIndex(
        (project) => project.id === movedProjectId,
      );
      const movedProject = nextProjects[movedIndex];
      toast(
        "success",
        movedProject
          ? `${movedProject.name} moved to position ${movedIndex + 1} of ${nextProjects.length}.`
          : "Project order saved.",
      );
    }
    setBusyId(null);
  };

  const deleteProject = async (project: ProjectListItem) => {
    if (
      !(await confirm(
        `Permanently delete “${project.name}” and all its stored files? This cannot be undone.`,
      ))
    )
      return;
    setBusyId(project.id);
    try {
      await permanentlyDeleteProject(project.id);
      await queryClient.invalidateQueries({
        queryKey: adminQueryKeys.projects,
      });
      toast("success", "Project deleted.");
    } catch (deleteError) {
      toast(
        "error",
        `${deleteError instanceof Error ? deleteError.message : "The project could not be deleted."} You can retry from this project row.`,
      );
    } finally {
      setBusyId(null);
    }
  };

  const moveProject = (projectId: string, targetId: string) => {
    if (!projects || projectId === targetId || busyId) return;
    const from = projects.findIndex((project) => project.id === projectId);
    const to = projects.findIndex((project) => project.id === targetId);
    if (from < 0 || to < 0) return;
    const next = [...projects];
    const [moved] = next.splice(from, 1);
    if (!moved) return;
    next.splice(to, 0, moved);
    void persistOrder(next, projectId);
  };

  return (
    <>
      <div className="mb-5 flex items-end justify-between gap-4 max-[639px]:items-stretch max-[639px]:flex-col">
        <div className="grid w-[min(100%,25rem)] gap-[0.4rem] max-[639px]:w-full">
          <input
            className="w-full min-h-[44px] px-[0.7rem] py-[0.55rem] rounded-[4px] border border-control-border bg-surface text-text [font:inherit] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            id="project-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name"
          />
        </div>
        <Link
          className="inline-flex min-h-[44px] mt-3 items-center justify-center gap-2 whitespace-nowrap px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer bg-accent text-on-accent no-underline hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] max-[639px]:self-start"
          to="/admin/projects/new"
        >
          <AdminIcon name="plus" />
          Add Project
        </Link>
      </div>
      {projectsQuery.isError && projects !== null && (
        <p
          className="mb-4 flex flex-wrap items-center gap-3 text-error"
          role="status"
        >
          Project data may be out of date.{" "}
          <button
            className="border-0 bg-transparent p-0 font-mono text-accent underline cursor-pointer"
            type="button"
            onClick={() => void projectsQuery.refetch()}
          >
            Retry refresh
          </button>
        </p>
      )}
      {projects === null ? (
        <AdminProjectsSkeleton />
      ) : loadError ? (
        <div
          className="p-4 border border-border rounded-[4px] text-error"
          role="alert"
        >
          <p className="mt-0 mb-4">
            Projects could not be loaded. Check your connection and try again.
          </p>
          <button
            className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            type="button"
            onClick={() => void projectsQuery.refetch()}
          >
            Retry
          </button>
        </div>
      ) : projects.length === 0 ? (
        <p className="mt-8 border-t border-border py-4 text-muted mb-4">
          No projects yet. Add a project to get started.
        </p>
      ) : visibleProjects.length === 0 ? (
        <p className="mt-8 border-t border-border py-4 text-muted mb-4">
          No projects match “{search.trim()}”.
        </p>
      ) : (
        <>
          <ul
            className="m-0 grid grid-cols-2 items-stretch gap-3 p-0 list-none max-[639px]:grid-cols-1"
            aria-describedby="project-order-help"
          >
            {visibleProjects.map((project, index) => {
              return (
                <li
                  className={`grid min-w-0 grid-cols-[auto_minmax(0,1fr)] content-start items-start gap-3 rounded-[4px] border border-border bg-surface p-4 ${draggedId === project.id ? "opacity-[0.55]" : ""} max-[639px]:gap-x-3 max-[639px]:gap-y-[0.6rem]`}
                  key={project.id}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    if (draggedId) moveProject(draggedId, project.id);
                    setDraggedId(null);
                  }}
                >
                  <button
                    className="admin-drag-handle row-span-2 inline-flex h-[2.75rem] min-h-[2.75rem] w-[2.75rem] min-w-[2.75rem] items-center justify-center p-0 border border-border rounded-[4px] bg-surface text-muted cursor-grab text-[1.4rem] touch-none [&:hover:not(:disabled)]:border-accent [&:hover:not(:disabled)]:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] [&:hover:not(:disabled)]:text-text active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
                    type="button"
                    draggable={busyId === null && !isFiltered}
                    disabled={busyId !== null || isFiltered}
                    aria-label={
                      isFiltered
                        ? "Project order is disabled while search is active. Clear the search to reorder."
                        : `Reorder ${project.name}, position ${index + 1} of ${visibleProjects.length}. Use the up or down arrow key to move.`
                    }
                    aria-keyshortcuts="ArrowUp ArrowDown"
                    title={
                      isFiltered
                        ? "Clear search to reorder"
                        : "Drag to reorder, or use the arrow keys"
                    }
                    onDragStart={(event) => {
                      setDraggedId(project.id);
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/plain", project.id);
                    }}
                    onDragEnd={() => setDraggedId(null)}
                    onKeyDown={(event) => {
                      if (event.key !== "ArrowUp" && event.key !== "ArrowDown")
                        return;
                      event.preventDefault();
                      const targetIndex =
                        index + (event.key === "ArrowUp" ? -1 : 1);
                      if (
                        targetIndex < 0 ||
                        targetIndex >= visibleProjects.length
                      )
                        return;
                      moveProject(project.id, visibleProjects[targetIndex].id);
                    }}
                  >
                    ⠿
                  </button>
                  <div className="min-w-0">
                    <h2 className="m-0 [overflow-wrap:anywhere] font-mono text-base font-semibold leading-[1.25] text-text">
                      {project.name}
                    </h2>
                    <p className="mt-[0.2rem] mb-0 text-muted text-[0.875rem]">
                      Last updated{" "}
                      <time dateTime={project.updated_at}>
                        {formatUpdatedAt(project.updated_at)}
                      </time>
                    </p>
                  </div>
                  <div className="col-span-full flex flex-wrap items-center justify-start gap-[0.4rem]">
                    <Link
                      className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap px-[0.65rem] border border-accent rounded-[4px] font-mono text-[0.8rem] cursor-pointer text-accent bg-transparent no-underline hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                      to={`/admin/projects/${project.id}`}
                    >
                      Edit
                    </Link>
                    <button
                      className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap px-[0.65rem] border border-error rounded-[4px] font-mono text-[0.8rem] cursor-pointer text-error bg-transparent hover:bg-[color-mix(in_srgb,var(--color-error)_14%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
                      type="button"
                      disabled={busyId !== null}
                      onClick={() => void deleteProject(project)}
                    >
                      {busyId === project.id ? "Deleting…" : "Delete"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          {busyId === "ordering" && (
            <p className="mt-0 mb-4" role="status" aria-live="polite">
              Saving project order…
            </p>
          )}
        </>
      )}
    </>
  );
}

const technologyIdToken = (id: string) => `technology:${id}`;
const newTechnologyToken = (name: string) => `new:${name}`;

function projectState(
  values: ProjectFormValues,
  technologyIds: string[],
  newTechnologyNames: string[],
  technologyOrder: string[],
) {
  return JSON.stringify([
    values,
    technologyIds,
    newTechnologyNames,
    technologyOrder,
  ]);
}

function removeTechnologyFromProjectState(state: string, technologyId: string) {
  try {
    const parsed: unknown = JSON.parse(state);
    if (!Array.isArray(parsed) || parsed.length !== 4) return state;
    const [
      values,
      rawTechnologyIds,
      rawNewTechnologyNames,
      rawTechnologyOrder,
    ] = parsed;
    if (
      typeof values !== "object" ||
      values === null ||
      !Array.isArray(rawTechnologyIds) ||
      !rawTechnologyIds.every((id): id is string => typeof id === "string") ||
      !Array.isArray(rawNewTechnologyNames) ||
      !rawNewTechnologyNames.every(
        (name): name is string => typeof name === "string",
      ) ||
      !Array.isArray(rawTechnologyOrder) ||
      !rawTechnologyOrder.every(
        (token): token is string => typeof token === "string",
      )
    )
      return state;
    return projectState(
      values as ProjectFormValues,
      rawTechnologyIds.filter((id) => id !== technologyId),
      rawNewTechnologyNames,
      rawTechnologyOrder.filter(
        (token) => token !== technologyIdToken(technologyId),
      ),
    );
  } catch {
    return state;
  }
}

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
  const pendingMediaUploadRef = useRef<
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
  const initialState = useRef(
    initialEditorData
      ? projectState(
          initialEditorData.project,
          initialEditorData.selectedTechnologyIds,
          [],
          initialEditorData.selectedTechnologyIds.map(technologyIdToken),
        )
      : "",
  );
  const currentState = projectState(
    values,
    technologyIds,
    newTechnologyNames,
    technologyOrder,
  );
  const dirtyBaseline =
    isNew && !createdProjectId
      ? projectState(EMPTY_PROJECT, [], [], [])
      : initialState.current;
  const isDirty = loadState === "ready" && dirtyBaseline !== currentState;
  const blocker = useBlocker(isDirty && !saving && !deleting);
  const blockedLocationKey =
    blocker.state === "blocked" ? blocker.location.key : null;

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
    if (blocker.state !== "blocked") return;
    let active = true;
    void confirm(
      "You have unsaved changes. Leave this page and discard them?",
      "Discard changes",
    ).then((proceed) => {
      if (!active) return;
      if (proceed) blocker.proceed();
      else blocker.reset();
    });
    return () => {
      active = false;
    };
  }, [blocker.state, blockedLocationKey, confirm]);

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

  const addTechnology = (event: { preventDefault(): void }) => {
    event.preventDefault();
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
      if (!isCreating && pendingMediaUploadRef.current && targetProjectId) {
        const uploadedMedia =
          await pendingMediaUploadRef.current(targetProjectId);
        if (!uploadedMedia) {
          setSaving(false);
          return;
        }
      }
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
      if (isCreating && pendingMediaUploadRef.current) {
        const uploadedMedia = await pendingMediaUploadRef.current(savedId);
        if (!uploadedMedia) {
          toast(
            "error",
            "Project saved. Finish the image change above, then save again to retry it.",
          );
          return;
        }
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
  const renderProjectField = (field: ProjectField | undefined) => {
    if (!field) return null;
    const [name, label, required] = field;
    const isStatus = name === "status";
    const isUrl = name === "repository_url" || name === "live_demo_url";
    const isMultiline = ["short_description", "key_features"].includes(name);
    const hintId = name === "key_features" ? `${name}-hint` : undefined;
    const describedBy =
      [fieldErrors[name] ? `${name}-error` : null, hintId]
        .filter(Boolean)
        .join(" ") || undefined;
    return (
      <div
        className={`grid min-w-0 content-start gap-[0.35rem] ${isMultiline ? "col-span-full" : ""}`}
        key={name}
      >
        <label className="font-mono text-[0.9rem]" htmlFor={name}>
          {label}
          {required && <span aria-hidden="true"> *</span>}
        </label>
        {isStatus ? (
          <CustomSelect
            id={name}
            accessibleLabel={label}
            value={values[name]}
            options={[
              { value: "", label: "Choose status" },
              { value: "planning", label: "Planning" },
              { value: "in_progress", label: "In progress" },
              { value: "completed", label: "Completed" },
            ]}
            onChange={(value) => updateField(name, value)}
            required
            invalid={Boolean(fieldErrors[name])}
            describedBy={fieldErrors[name] ? `${name}-error` : undefined}
          />
        ) : isMultiline ? (
          <textarea
            className="w-full min-h-24 resize-y rounded-[4px] border border-control-border bg-surface px-[0.7rem] py-[0.6rem] text-text [font:inherit] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            id={name}
            name={name}
            value={values[name]}
            onChange={(event) => updateField(name, event.target.value)}
            rows={name === "short_description" ? 2 : 4}
            required={required}
            aria-invalid={Boolean(fieldErrors[name])}
            aria-describedby={describedBy}
          />
        ) : (
          <input
            className="w-full min-h-[44px] rounded-[4px] border border-control-border bg-surface px-[0.7rem] py-[0.6rem] text-text [font:inherit] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            id={name}
            name={name}
            type={isUrl ? "url" : "text"}
            value={values[name]}
            onChange={(event) => updateField(name, event.target.value)}
            required={required}
            aria-invalid={Boolean(fieldErrors[name])}
            aria-describedby={fieldErrors[name] ? `${name}-error` : undefined}
          />
        )}
        {name === "key_features" && (
          <span className="admin-field-hint" id="key_features-hint">
            One feature per line. Each line appears as a bullet on the public
            page.
          </span>
        )}
        {fieldErrors[name] && (
          <span className="text-error text-[0.875rem]" id={`${name}-error`}>
            {fieldErrors[name]}
          </span>
        )}
      </div>
    );
  };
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
          className="inline-grid h-11 w-11 flex-none place-items-center rounded-[4px] border border-transparent bg-transparent p-0 text-muted text-xl leading-none cursor-pointer hover:border-error hover:text-error focus-visible:border-error focus-visible:text-error disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
          type="button"
          aria-label={`Delete technology ${technology.name}`}
          title={`Delete ${technology.name}`}
          disabled={deletingTechnologyId !== null}
          onClick={() => handleDeleteTechnology(technology)}
        >
          <AdminIcon name="trash" />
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
      <button
        className="inline-flex items-center gap-2 mb-4 min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
        type="button"
        onClick={() => navigate("/admin/projects")}
      >
        <AdminIcon name="back" />
        Back
      </button>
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
                <fieldset className="m-0 grid gap-[0.8rem] rounded-[4px] border border-border p-4">
                  <legend className="px-[0.35rem] font-mono font-semibold">
                    Technologies
                  </legend>
                  {technologies.length === 0 &&
                  newTechnologyNames.length === 0 ? (
                    <p className="text-muted text-[0.9rem] m-0 mb-3">
                      No technologies have been used yet. Add one below.
                    </p>
                  ) : (
                    <div
                      className="flex flex-wrap gap-2"
                      role="list"
                      aria-label="Selected technologies"
                    >
                      {orderedTechnologyItems.map(
                        ({ token, name, technology }) =>
                          technologyChip(token, name, technology),
                      )}
                    </div>
                  )}
                  {availableTechnologies.length > 0 && (
                    <div
                      className="flex flex-wrap gap-2"
                      role="list"
                      aria-label="Available technologies"
                    >
                      {availableTechnologies.map((technology) => (
                        <div
                          className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-border bg-surface pl-[0.65rem] pr-[0.35rem]"
                          key={technology.id}
                          role="listitem"
                        >
                          <label className="inline-flex min-h-[42px] items-center gap-2 cursor-pointer">
                            <input
                              className="h-4 w-4 accent-accent focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                              type="checkbox"
                              checked={false}
                              onChange={() => toggleTechnology(technology.id)}
                            />
                            <span>{technology.name}</span>
                          </label>
                          <button
                            className="inline-grid h-11 w-11 flex-none place-items-center rounded-[4px] border border-transparent bg-transparent p-0 text-muted text-xl leading-none cursor-pointer hover:border-error hover:text-error focus-visible:border-error focus-visible:text-error disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                            type="button"
                            aria-label={`Delete technology ${technology.name}`}
                            title={`Delete ${technology.name}`}
                            disabled={deletingTechnologyId !== null}
                            onClick={() => handleDeleteTechnology(technology)}
                          >
                            <AdminIcon name="trash" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="grid max-w-[30rem] gap-[0.35rem]">
                    <label
                      className="font-mono text-[0.9rem]"
                      htmlFor="new-technology"
                    >
                      Add a reusable technology
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        className="w-full min-h-[44px] rounded-[4px] border border-control-border bg-surface px-[0.7rem] py-[0.6rem] text-text [font:inherit] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                        id="new-technology"
                        value={newTechnologyName}
                        onChange={(event) =>
                          setNewTechnologyName(event.target.value)
                        }
                      />
                      <button
                        className="grid h-11 w-11 flex-none place-items-center rounded-[4px] border border-accent bg-transparent text-accent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                        type="button"
                        aria-label="Add reusable technology"
                        title="Add reusable technology"
                        onClick={addTechnology}
                        disabled={!newTechnologyName.trim()}
                      >
                        <AdminIcon name="plus" />
                      </button>
                    </div>
                  </div>
                </fieldset>
              </div>
              {renderProjectField(
                PROJECT_FIELDS.find(([name]) => name === "key_features"),
              )}
            </div>
            <ProjectMediaManager
              projectId={
                createdProjectId ?? (isNew ? null : (projectId ?? null))
              }
              onRegisterPendingUpload={(
                upload: ((id: string) => Promise<boolean>) | null,
              ) => {
                pendingMediaUploadRef.current = upload;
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

export function AdminSectionPlaceholder({ title }: { title: string }) {
  return (
    <p className="mt-5 max-w-[62ch] text-lg text-muted mb-4">
      {title} dashboard section will be implemented in a later task.
    </p>
  );
}
