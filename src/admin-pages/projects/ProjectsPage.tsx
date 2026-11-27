import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../../lib/supabase.ts";
import { permanentlyDeleteProject } from "../../lib/project-admin.ts";
import type { Tables } from "../../types/database.types.ts";
import { AdminProjectsSkeleton } from "../../shared/components/Skeletons.tsx";
import { invalidatePublicPortfolioCache } from "../../lib/public-content-cache.ts";
import { useConfirm, useToast } from "../../shared/components/Toast.tsx";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { adminQueryKeys } from "../shared/query-client.ts";
import { AdminIcon } from "../../shared/components/Icon.tsx";

type ProjectListItem = Pick<
  Tables<"projects">,
  "id" | "name" | "updated_at"
> & { sort_order?: number };

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
});

function formatUpdatedAt(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown" : dateFormatter.format(date);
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

export function AdminSectionPlaceholder({ title }: { title: string }) {
  return (
    <p className="mt-5 max-w-[62ch] text-lg text-muted mb-4">
      {title} dashboard section will be implemented in a later task.
    </p>
  );
}
