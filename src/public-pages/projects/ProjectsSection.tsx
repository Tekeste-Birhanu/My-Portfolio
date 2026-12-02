import { Link } from "react-router-dom";
import type { PublicProjectCard } from "../../types/content.ts";
import { formatTechnologyLabel } from "../display-labels.ts";
import { Reveal } from "../home/Reveal.tsx";
import { SectionLoadError } from "../home/SectionLoadError.tsx";
import { PublicProjectsSkeleton } from "../../shared/components/Skeletons.tsx";
import {
  CONTENT_SECTION_CLASSES as PROJECT_SECTION_CLASSES,
  CONTENT_SECTION_HEADING_CLASSES,
} from "../home/section-classes.ts";

interface ProjectsSectionProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  projects: PublicProjectCard[] | null;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
}

export function ProjectsSection({
  sectionRef,
  projects,
  loading,
  error,
  onRetry,
}: ProjectsSectionProps) {
  return (
    <section
      className={PROJECT_SECTION_CLASSES}
      id="projects"
      aria-labelledby="projects-title"
      ref={sectionRef}
    >
      <Reveal
        as="h2"
        className={CONTENT_SECTION_HEADING_CLASSES}
        id="projects-title"
      >
        Featured Projects
      </Reveal>
      {loading && <PublicProjectsSkeleton />}
      {Boolean(error) && !projects && (
        <SectionLoadError label="Projects" onRetry={onRetry} />
      )}
      {projects && projects.length === 0 ? (
        <p className="mt-8 border-t border-border py-4 text-muted mb-4">
          No projects yet.
        </p>
      ) : projects && projects.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 items-stretch gap-6 min-[640px]:grid-cols-2 min-[1024px]:grid-cols-3 min-[1024px]:gap-8">
          {projects.map((project, index) => (
            <ProjectEntry
              key={project.id}
              project={project}
              revealDelay={index * 120}
            />
          ))}
        </div>
      ) : null}
    </section>
  );
}

function ProjectEntry({
  project,
  revealDelay,
}: {
  project: PublicProjectCard;
  revealDelay: number;
}) {
  const status =
    project.status === "planning"
      ? "Planning"
      : project.status === "in_progress"
        ? "In progress"
        : "Completed";
  return (
    <Reveal
      as="article"
      className={`group relative flex min-w-0 flex-col items-stretch gap-0 overflow-hidden rounded-[8px] border border-border bg-surface [transition:transform_0.22s_ease,border-color_0.22s_ease] motion-reduce:transition-none active:-translate-y-[2px] min-[640px]:h-full min-[640px]:p-0 project-entry ${project.slug ? "cursor-pointer [@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:border-accent" : ""}`}
      delay={revealDelay}
    >
      {project.image && (
        <img
          className={`block w-full aspect-[2/1] border-0 rounded-none bg-surface object-cover object-top transition-transform duration-500 ease-[ease] motion-reduce:transition-none min-[640px]:w-full project-image ${project.slug ? "[@media(hover:hover)]:group-hover:scale-[1.03]" : ""}`}
          src={project.image.url}
          alt={project.image.alt_text}
          loading="lazy"
        />
      )}
      <div className="project-copy flex min-w-0 flex-1 flex-col p-5">
        <div className="mb-3 flex flex-wrap items-baseline gap-x-4 gap-y-2">
          <h3 className="m-0 min-w-0 font-mono text-xl font-bold leading-[1.35] text-text [overflow-wrap:anywhere]">
            {project.name}
          </h3>
          <span className="inline-flex min-h-[28px] items-center rounded-[4px] border border-border px-[0.55rem] py-[0.15rem] font-mono text-[0.9rem] leading-[1.35] text-muted whitespace-nowrap">
            {status}
          </span>
        </div>
        <p className="mt-0 mb-4 line-clamp-2">{project.shortDescription}</p>
        {project.technologies.length > 0 && (
          <ul
            className="mt-0 mb-5 flex list-none flex-wrap gap-2 p-0"
            aria-label={`${project.name} technologies`}
          >
            {project.technologies.map((technology) => (
              <li
                className="inline-flex min-h-[28px] items-center rounded-[4px] border border-[color-mix(in_srgb,var(--color-accent)_38%,var(--color-border))] bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] px-[0.55rem] py-[0.15rem] font-mono text-[0.8rem] leading-[1.35] font-semibold text-accent"
                key={technology}
              >
                {formatTechnologyLabel(technology)}
              </li>
            ))}
          </ul>
        )}
        {(project.slug || project.repositoryUrl || project.liveDemoUrl) && (
          <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3">
            {(project.repositoryUrl || project.liveDemoUrl) && (
              <>
                {project.repositoryUrl && (
                  <a
                    className="relative z-[2] inline-flex min-h-11 items-center gap-2 font-mono text-[0.9rem] text-accent underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                    href={project.repositoryUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Source code for ${project.name}`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="size-4 fill-current"
                      aria-hidden="true"
                      focusable="false"
                    >
                      <path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.76-.24.76-.54v-2.1c-3.13.68-3.8-1.33-3.8-1.33-.52-1.3-1.26-1.65-1.26-1.65-1.03-.71.08-.7.08-.7 1.14.08 1.74 1.17 1.74 1.17 1.01 1.73 2.63 1.23 3.28.94.1-.73.4-1.23.71-1.51-2.5-.29-5.12-1.26-5.12-5.59 0-1.24.44-2.24 1.17-3.03-.12-.29-.51-1.44.11-2.99 0 0 .95-.31 3.09 1.16a10.7 10.7 0 0 1 5.62 0c2.14-1.47 3.08-1.16 3.08-1.16.62 1.55.23 2.7.12 2.99.72.79 1.16 1.79 1.16 3.03 0 4.34-2.63 5.29-5.15 5.57.4.36.76 1.04.76 2.1v3.1c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8Z" />
                    </svg>
                    Source code
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                )}
                {project.liveDemoUrl && (
                  <a
                    className="relative z-[2] inline-flex min-h-11 items-center gap-2 font-mono text-[0.9rem] text-accent underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                    href={project.liveDemoUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Live demo for ${project.name}`}
                  >
                    Live demo
                    <svg
                      viewBox="0 0 20 20"
                      className="size-4"
                      aria-hidden="true"
                      focusable="false"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M11 3h6v6M17 3l-8 8M15 11v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
                    </svg>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                )}
              </>
            )}
            {project.slug && (
              <Link
                className="static ml-auto inline-flex min-h-11 items-center no-underline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] after:absolute after:inset-0 after:z-0 after:content-[''] project-card-link"
                to={`/projects/${project.slug}`}
                aria-label={`View ${project.name}`}
              >
                <span className="relative z-[1] inline-flex min-h-11 items-center gap-2 font-mono text-[0.9rem] text-accent no-underline underline-offset-[0.2em] transition-colors [@media(hover:hover)]:hover:text-text">
                  View
                  <svg
                    viewBox="0 0 20 20"
                    className="size-4"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M12 3h5v5M17 3l-6 6M8 17H3v-5M3 17l6-6" />
                  </svg>
                </span>
              </Link>
            )}
          </div>
        )}
      </div>
    </Reveal>
  );
}
