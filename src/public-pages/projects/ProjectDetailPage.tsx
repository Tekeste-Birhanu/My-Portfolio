import { useEffect, useRef, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { getPublicProjectBySlug } from "../../lib/public-content.ts";
import type { PublicProjectDetail } from "../../types/content.ts";
import { formatTechnologyLabel } from "../display-labels.ts";
import {
  BackToProjectsLink,
  LoadingPage,
  NotFoundPage,
  PageLayout,
  ServiceUnavailablePage,
} from "../../shared/components/PublicPageStates.tsx";
export default function ProjectDetailPage() {
  const { slug = "" } = useParams();
  const [project, setProject] = useState<PublicProjectDetail | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let current = true;
    setProject(null);
    setNotFound(false);
    setError(false);
    getPublicProjectBySlug(slug)
      .then((match) => {
        if (!current) return;
        setProject(match ?? null);
        setNotFound(!match);
      })
      .catch(() => {
        if (current) setError(true);
      });
    return () => {
      current = false;
    };
  }, [slug]);

  if (error)
    return (
      <ServiceUnavailablePage message="The project could not be loaded. Please try again shortly." />
    );
  if (notFound) return <NotFoundPage project />;
  if (!project) return <LoadingPage title="Loading project" />;
  if (project.slug !== slug)
    return <Navigate to={`/projects/${project.slug}`} replace />;
  return (
    <PageLayout
      title={project.name}
      titleAside={
        <>
          <span className="inline-flex min-h-[28px] shrink-0 items-center rounded-[4px] border border-border px-[0.55rem] py-[0.15rem] font-mono text-[0.9rem] leading-[1.35] text-muted whitespace-nowrap">
            {project.status === "planning"
              ? "Planning"
              : project.status === "in_progress"
                ? "In progress"
                : "Completed"}
          </span>
          {(project.liveDemoUrl || project.repositoryUrl) && (
            <div className="flex w-full flex-wrap items-center gap-3 min-[640px]:w-auto">
              {project.liveDemoUrl && (
                <a
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[4px] border border-accent px-2 py-1 font-mono text-sm no-underline bg-accent text-on-accent hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] min-[640px]:min-h-[44px] min-[640px]:gap-2 min-[640px]:px-4 min-[640px]:py-[0.55rem] min-[640px]:text-base"
                  href={project.liveDemoUrl}
                  target="_blank"
                  rel="noreferrer"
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
                </a>
              )}
              {project.repositoryUrl && (
                <a
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[4px] border border-accent px-2 py-1 font-mono text-sm text-accent no-underline bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] min-[640px]:min-h-[44px] min-[640px]:gap-2 min-[640px]:px-4 min-[640px]:py-[0.55rem] min-[640px]:text-base"
                  href={project.repositoryUrl}
                  target="_blank"
                  rel="noreferrer"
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
                </a>
              )}
            </div>
          )}
        </>
      }
      backToProjects
      panel
    >
      <div className="mt-2">
        <p className="mt-3 mb-0 max-w-[70ch] text-base text-muted">
          {project.shortDescription}
        </p>
        {project.technologies.length > 0 && (
          <div className="mt-5">
            <h2 className="mb-[0.65rem] text-accent font-mono font-medium leading-[1.25] mt-0 text-xl">
              Technologies
            </h2>
            <ul className="mt-0 flex list-none flex-wrap gap-2 p-0">
              {project.technologies.map((item) => (
                <li
                  className="inline-flex min-h-[28px] max-w-full items-center rounded-[4px] border border-border bg-surface px-[0.55rem] py-[0.15rem] font-mono text-sm leading-[1.35] [overflow-wrap:anywhere]"
                  key={item}
                >
                  {formatTechnologyLabel(item)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <ProjectGallery project={project} />
      {project.keyFeatures?.trim() && (
        <div className="mt-5">
          <h2 className="mb-[0.65rem] text-accent font-mono font-medium leading-[1.25] mt-0 text-xl">
            Key features
          </h2>
          <ul className="my-0 flex list-disc flex-col gap-[0.35rem] pl-6 leading-[1.6]">
            {project.keyFeatures
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean)
              .map((feature, index) => (
                <li key={index}>{feature}</li>
              ))}
          </ul>
        </div>
      )}
      <BackToProjectsLink className="mt-5 mb-0 inline-flex min-h-11 items-center gap-0 font-mono font-semibold no-underline" />
    </PageLayout>
  );
}

function ProjectGallery({ project }: { project: PublicProjectDetail }) {
  const images = project.media;
  const [selected, setSelected] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const sliderRef = useRef<HTMLDivElement | null>(null);
  const scrollSettleTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const activeIndex = lightboxIndex ?? selected;

  useEffect(() => {
    if (dialogRef.current?.open) dialogRef.current.close();
    sliderRef.current?.scrollTo({ left: 0, behavior: "auto" });
    if (scrollSettleTimeoutRef.current) {
      clearTimeout(scrollSettleTimeoutRef.current);
      scrollSettleTimeoutRef.current = null;
    }
    setSelected(0);
    setLightboxIndex(null);
  }, [project.id]);

  useEffect(
    () => () => {
      if (scrollSettleTimeoutRef.current)
        clearTimeout(scrollSettleTimeoutRef.current);
    },
    [],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (lightboxIndex !== null && dialog && !dialog.open) {
      dialog.showModal();
      closeRef.current?.focus();
    }
  }, [lightboxIndex]);

  if (!images.length) return null;
  const goTo = (index: number) => {
    const next = (index + images.length) % images.length;
    setSelected(next);
    sliderRef.current?.scrollTo({
      left: next * sliderRef.current.clientWidth,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  };
  const closeLightbox = () => {
    if (dialogRef.current?.open) dialogRef.current.close();
    goTo(activeIndex);
    setLightboxIndex(null);
    requestAnimationFrame(() => triggerRef.current?.focus());
  };
  const move = (direction: number) => {
    const next = (activeIndex + direction + images.length) % images.length;
    goTo(next);
    setLightboxIndex(next);
  };

  return (
    <div
      className="mt-4"
      role="group"
      aria-label={`${project.name} screenshots`}
    >
      <div className="mx-auto grid w-full max-w-[calc(49.75rem_+_7rem)] grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-x-3 gap-y-2">
        <div className="relative col-span-3 row-start-1 mx-auto flex h-[min(70vh,28rem)] min-h-[10rem] w-full max-w-[49.75rem] items-center justify-center overflow-hidden rounded-[4px] border border-border bg-bg max-[639px]:h-[min(45vh,18rem)] max-[639px]:min-h-[8rem] min-[640px]:col-start-2 min-[640px]:col-span-1">
          <div
            className="flex h-full w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth motion-reduce:scroll-auto"
            ref={sliderRef}
            role="group"
            aria-label="Project image slider"
            tabIndex={0}
            onScroll={(event) => {
              const slider = event.currentTarget;
              if (scrollSettleTimeoutRef.current)
                clearTimeout(scrollSettleTimeoutRef.current);
              scrollSettleTimeoutRef.current = setTimeout(() => {
                const width = slider.clientWidth;
                if (width > 0)
                  setSelected(Math.round(slider.scrollLeft / width));
                scrollSettleTimeoutRef.current = null;
              }, 120);
            }}
            onKeyDown={(event) => {
              if (images.length < 2) return;
              if (event.key === "ArrowLeft") {
                event.preventDefault();
                goTo(selected - 1);
              } else if (event.key === "ArrowRight") {
                event.preventDefault();
                goTo(selected + 1);
              }
            }}
          >
            {images.map((image, index) => (
              <button
                className="grid h-full w-full flex-[0_0_100%] snap-center cursor-zoom-in place-items-center border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-3px]"
                type="button"
                key={image.id}
                onClick={(event) => {
                  if (selected !== index) goTo(index);
                  triggerRef.current = event.currentTarget;
                  setLightboxIndex(index);
                }}
                aria-label={`Open image viewer: ${image.alt_text}`}
              >
                <img
                  className="block h-full w-full object-contain"
                  src={image.url}
                  alt={image.alt_text}
                  fetchPriority={index === 0 ? "high" : "auto"}
                  loading={index === 0 ? "eager" : "lazy"}
                  decoding="async"
                />
              </button>
            ))}
          </div>
          {images.length > 1 && (
            <>
              <button
                className="absolute left-3 top-1/2 z-[1] grid size-11 -translate-y-1/2 place-items-center rounded-[4px] border border-border bg-bg/80 font-mono text-muted backdrop-blur-sm hover:border-control-border hover:bg-surface hover:text-text focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] max-[639px]:left-2"
                type="button"
                onClick={() => goTo(selected - 1)}
                aria-label="Previous image"
              >
                <svg
                  viewBox="0 0 20 20"
                  className="size-5"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m12.5 4.5-5.5 5.5 5.5 5.5" />
                </svg>
              </button>
              <button
                className="absolute right-3 top-1/2 z-[1] grid size-11 -translate-y-1/2 place-items-center rounded-[4px] border border-border bg-bg/80 font-mono text-muted backdrop-blur-sm hover:border-control-border hover:bg-surface hover:text-text focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] max-[639px]:right-2"
                type="button"
                onClick={() => goTo(selected + 1)}
                aria-label="Next image"
              >
                <svg
                  viewBox="0 0 20 20"
                  className="size-5"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="m7.5 4.5 5.5 5.5-5.5 5.5" />
                </svg>
              </button>
            </>
          )}
        </div>
        {images.length > 1 && (
          <div
            className="col-start-2 row-start-2 flex flex-wrap items-center justify-center gap-0 min-[640px]:gap-2"
            role="group"
            aria-label="Choose project image"
          >
            {images.map((image, index) => (
              <button
                className={`grid h-11 w-9 place-items-center rounded-full border-0 bg-transparent p-0 after:size-2.5 after:rounded-full after:border after:border-accent after:content-[''] ${index === selected ? "after:bg-accent" : "after:bg-transparent"} focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] min-[640px]:size-11`}
                type="button"
                key={image.id}
                onClick={() => goTo(index)}
                aria-label={`Show image ${index + 1}`}
                aria-current={index === selected ? "true" : undefined}
              />
            ))}
          </div>
        )}
      </div>
      <dialog
        className="fixed inset-0 h-[100dvh] max-h-[100dvh] w-[min(100vw,72rem)] max-w-[100vw] border-0 bg-[#141414] p-4 text-white open:grid open:grid-rows-[auto_minmax(0,1fr)] open:items-center max-[639px]:p-3 backdrop:bg-[rgb(0_0_0_/_88%)]"
        ref={dialogRef}
        aria-label={`${project.name} image viewer`}
        onCancel={() => setLightboxIndex(null)}
        onClose={() => {
          goTo(activeIndex);
          setLightboxIndex(null);
          requestAnimationFrame(() => triggerRef.current?.focus());
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" && images.length > 1) {
            event.preventDefault();
            move(-1);
          }
          if (event.key === "ArrowRight" && images.length > 1) {
            event.preventDefault();
            move(1);
          }
        }}
        onTouchStart={(event) => {
          touchStartRef.current = {
            x: event.changedTouches[0].clientX,
            y: event.changedTouches[0].clientY,
          };
        }}
        onTouchEnd={(event) => {
          const start = touchStartRef.current;
          if (!start || images.length < 2) return;
          const dx = event.changedTouches[0].clientX - start.x;
          const dy = event.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy))
            move(dx < 0 ? 1 : -1);
          touchStartRef.current = null;
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <span aria-live="polite">
            Image {activeIndex + 1} of {images.length}
          </span>
          <button
            className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer text-accent bg-transparent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] text-white [border-color:rgb(255_255_255_/_65%)] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            ref={closeRef}
            type="button"
            aria-label="Close image viewer"
            onClick={closeLightbox}
          >
            X
          </button>
        </div>
        {images.length > 1 && (
          <button
            className="fixed top-1/2 left-4 z-[1] h-12 w-12 -translate-y-1/2 cursor-pointer rounded-full border border-[rgb(255_255_255_/_65%)] bg-[rgb(0_0_0_/_55%)] text-[2rem] leading-none text-white max-[639px]:left-2 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            type="button"
            onClick={() => move(-1)}
            aria-label="Previous image"
          >
            ‹
          </button>
        )}
        <img
          className="m-auto block max-h-[calc(100dvh_-_6rem)] max-w-[min(100%,64rem)] object-contain"
          src={images[activeIndex].url}
          alt={images[activeIndex].alt_text}
        />
        {images.length > 1 && (
          <button
            className="fixed top-1/2 right-4 z-[1] h-12 w-12 -translate-y-1/2 cursor-pointer rounded-full border border-[rgb(255_255_255_/_65%)] bg-[rgb(0_0_0_/_55%)] text-[2rem] leading-none text-white max-[639px]:right-2 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            type="button"
            onClick={() => move(1)}
            aria-label="Next image"
          >
            ›
          </button>
        )}
      </dialog>
    </div>
  );
}
