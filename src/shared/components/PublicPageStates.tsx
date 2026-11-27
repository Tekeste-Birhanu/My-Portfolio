import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ProjectDetailSkeleton } from "./Skeletons.tsx";

interface PageLayoutProps {
  eyebrow?: string;
  title: string;
  titleAside?: ReactNode;
  children?: ReactNode;
  backToProjects?: boolean;
  panel?: boolean;
  animated?: boolean;
}

export function PageLayout({
  eyebrow,
  title,
  titleAside,
  children,
  backToProjects = false,
  panel = false,
  animated = false,
}: PageLayoutProps) {
  return (
    <section
      className={`py-[clamp(2rem,4vw,3rem)] max-[639px]:py-8${panel ? " min-[1024px]:pt-0" : ""}${animated ? " error-page-enter" : ""}`}
      aria-labelledby="page-title"
    >
      {backToProjects && !panel && (
        <BackToProjectsLink className="mb-4 inline-flex min-h-11 items-center gap-0 font-mono font-semibold no-underline" />
      )}
      {eyebrow && (
        <p className="m-0 mb-3 font-mono text-[0.875rem] tracking-[0.08em] text-accent uppercase">
          {eyebrow}
        </p>
      )}
      <div
        className={
          panel
            ? "rounded-[4px] border border-border bg-surface p-[clamp(1.25rem,3vw,1.75rem)] project-detail-panel"
            : undefined
        }
      >
        {backToProjects && panel && (
          <BackToProjectsLink className="mb-4 inline-flex min-h-11 items-center gap-0 font-mono font-semibold no-underline" />
        )}
        {titleAside ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1
              className={
                panel
                  ? "font-mono font-medium leading-[1.25] text-text max-w-[32ch] text-[clamp(1.5rem,3.5vw,2rem)] m-0"
                  : "font-mono font-medium leading-[1.25] text-text max-w-[18ch] text-[clamp(1.75rem,5vw,2.5rem)] m-0"
              }
              id="page-title"
            >
              {title}
            </h1>
            {titleAside}
          </div>
        ) : (
          <h1
            className={
              panel
                ? "font-mono font-medium leading-[1.25] text-text max-w-[32ch] text-[clamp(1.5rem,3.5vw,2rem)] m-0"
                : "font-mono font-medium leading-[1.25] text-text max-w-[18ch] text-[clamp(1.75rem,5vw,2.5rem)] m-0"
            }
            id="page-title"
          >
            {title}
          </h1>
        )}
        {children}
      </div>
    </section>
  );
}

export function BackToProjectsLink({ className }: { className?: string }) {
  return (
    <Link
      className={`${className ?? ""} text-accent underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]`}
      to="/#projects"
      aria-label="Back to Projects"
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
  );
}

export function NotFoundPage({ project = false }: { project?: boolean }) {
  return (
    <PageLayout
      eyebrow="404"
      title={project ? "Project not found" : "Page not found"}
      animated
    >
      <p className="mt-5 max-w-[62ch] text-lg text-muted mb-4">
        {project
          ? "This project may have been removed or the address may be incorrect."
          : "That address doesn’t match a page on this site."}
      </p>
      <Link
        className="inline-flex min-h-11 items-center gap-[0.45rem] font-mono font-semibold text-accent underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
        to="/"
      >
        Go to Home <span aria-hidden="true">→</span>
      </Link>
    </PageLayout>
  );
}

export function AdminNotFoundPage() {
  return (
    <PageLayout eyebrow="404 · Administrator" title="Admin page not found" animated>
      <p className="mb-4 mt-5 max-w-[62ch] text-lg text-muted">
        That address doesn’t match a page in the admin area.
      </p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Link
          className="inline-flex min-h-11 items-center font-mono font-semibold text-accent underline-offset-[0.2em] hover:underline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
          to="/admin"
        >
          Admin sign in
        </Link>
        <Link
          className="inline-flex min-h-11 items-center font-mono font-semibold text-accent underline-offset-[0.2em] hover:underline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
          to="/"
        >
          Portfolio home
        </Link>
      </div>
    </PageLayout>
  );
}

export function LoadingPage({ title = "Loading" }: { title?: string }) {
  return (
    <PageLayout title={title} backToProjects panel>
      <ProjectDetailSkeleton />
    </PageLayout>
  );
}

export function ErrorPage({
  message = "Something went wrong. Please try again.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <PageLayout eyebrow="Unable to continue" title="Something went wrong">
      <p className="mt-5 max-w-[62ch] text-lg text-muted mb-4" role="alert">
        {message}
      </p>
      {onRetry && (
        <button
          className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
          type="button"
          onClick={onRetry}
        >
          Try again
        </button>
      )}
    </PageLayout>
  );
}

export function ServiceUnavailablePage({
  message = "The portfolio service is unavailable. Please try again shortly.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <PageLayout eyebrow="Temporary issue" title="Content can’t load right now" animated>
      <p className="mt-5 max-w-[62ch] text-lg text-muted mb-4" role="alert">
        {message}
      </p>
      <button
        className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
        type="button"
        onClick={onRetry ?? (() => window.location.reload())}
      >
        Retry
      </button>
    </PageLayout>
  );
}
