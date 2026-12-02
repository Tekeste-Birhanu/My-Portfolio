import type { ReactNode } from "react";

interface BarProps {
  className?: string;
  width?: string;
  height?: string;
  roundedClassName?: string;
}

interface LoadingStatusProps {
  label: string;
  children: ReactNode;
  className?: string;
}

function Bar({
  className = "",
  width = "100%",
  height = "1rem",
  roundedClassName = "rounded-[4px]",
}: BarProps) {
  return (
    <span
      className={`block max-w-full ${roundedClassName} bg-[linear-gradient(100deg,var(--color-surface)_25%,var(--color-surface-subtle)_45%,var(--color-surface)_65%)] [background-size:220%_100%] animate-skeleton-shimmer motion-reduce:animate-none ${className}`}
      style={{ width, height }}
      aria-hidden="true"
    />
  );
}

function LoadingStatus({
  label,
  children,
  className = "",
}: LoadingStatusProps) {
  return (
    <div
      className={`content-skeleton-status ${className}`}
      role="status"
      aria-label={label}
    >
      <span className="sr-only">{label}</span>
      <div className="contents pointer-events-none" aria-hidden="true">
        {children}
      </div>
    </div>
  );
}

export function ProjectDetailSkeleton() {
  return (
    <LoadingStatus label="Loading project details" className="block">
      <Bar
        className="m-0 inline-flex min-h-[28px] shrink-0 items-center rounded-full border border-border px-[0.55rem] py-[0.15rem] font-mono text-[0.8rem] leading-[1.35]"
        width="6rem"
        height="1.75rem"
      />
      <div className="mt-2 grid grid-cols-1 items-start gap-4 min-[641px]:grid-cols-[minmax(0,1fr)_minmax(12rem,0.65fr)]">
        <div className="grid content-start gap-[0.8rem]">
          <Bar height="1rem" />
          <Bar width="82%" height="1rem" />
        </div>
        <div>
          <Bar width="42%" height="1.4rem" />
          <ul
            className="mt-[0.65rem] flex list-none flex-wrap gap-2 p-0"
            aria-hidden="true"
          >
            {[0, 1, 2].map((item) => (
              <li
                className="inline-flex min-h-[28px] items-center rounded-[4px] border border-border bg-surface px-[0.55rem] py-[0.15rem] font-mono text-[0.8rem] leading-[1.35]"
                key={item}
              >
                <Bar width={`${4 + item}rem`} height="1.5rem" />
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-5">
        <div
          className="relative mx-auto aspect-video max-h-[28rem] w-full max-w-[49.75rem] overflow-hidden rounded-[4px] border border-border bg-surface"
          aria-hidden="true"
        >
          <Bar
            className="h-full w-full rounded-none bg-surface"
            height="auto"
          />
          <Bar
            className="absolute top-1/2 left-3 h-11 w-11 -translate-y-1/2 rounded-full border border-border bg-bg"
            width="2.75rem"
            height="2.75rem"
          />
          <Bar
            className="absolute top-1/2 right-3 h-11 w-11 -translate-y-1/2 rounded-full border border-border bg-bg"
            width="2.75rem"
            height="2.75rem"
          />
        </div>
        <div
          className="mt-2 flex items-center justify-center gap-2"
          aria-hidden="true"
        >
          {[0, 1, 2].map((item) => (
            <Bar
              className="h-3 w-3 rounded-full border border-accent bg-surface"
              width="0.75rem"
              height="0.75rem"
              key={item}
            />
          ))}
          <Bar className="ml-2" width="2rem" height="0.9rem" />
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2" aria-hidden="true">
        <Bar width="6rem" height="2.75rem" />
        <Bar width="6rem" height="2.75rem" />
      </div>
      <div className="mt-5 grid gap-[0.8rem]">
        <Bar width="34%" height="1.4rem" />
        <div className="grid content-start gap-[0.8rem]">
          <Bar height="1rem" />
          <Bar width="88%" height="1rem" />
          <Bar width="74%" height="1rem" />
        </div>
      </div>
    </LoadingStatus>
  );
}

export function PublicProjectsSkeleton() {
  return (
    <LoadingStatus
      label="Loading projects"
      className="public-project-skeletons"
    >
      <div
        className="mt-4 grid grid-cols-1 items-stretch gap-6 min-[640px]:grid-cols-2 min-[1024px]:grid-cols-3 min-[1024px]:gap-8"
        aria-hidden="true"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <article
            className="relative flex min-w-0 flex-col gap-0 overflow-hidden rounded-[8px] border border-border bg-surface min-[640px]:h-full min-[640px]:p-0"
            key={index}
          >
            <Bar
              className="w-full aspect-[2/1] border-0 bg-surface object-cover object-top"
              roundedClassName="rounded-none"
              height="auto"
            />
            <div className="project-copy flex min-w-0 flex-1 flex-col p-4">
              <div className="mb-3 flex flex-wrap items-baseline gap-x-4 gap-y-2">
                <Bar width="52%" height="1.4rem" />
                <Bar width="5rem" height="1.5rem" />
              </div>
              <div className="grid content-start gap-[0.8rem]">
                <Bar width="86%" />
                <Bar width="70%" />
              </div>
              <ul
                className="mt-3 flex list-none flex-wrap gap-2 p-0"
                aria-hidden="true"
              >
                {[0, 1, 2].map((item) => (
                  <li
                    className="inline-flex min-h-[28px] items-center rounded-[4px] border border-[color-mix(in_srgb,var(--color-accent)_38%,var(--color-border))] bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] px-[0.55rem] py-[0.15rem] font-mono text-[0.8rem] leading-[1.35] font-semibold text-accent"
                    key={item}
                  >
                    <Bar width={`${4 + item}rem`} height="1.5rem" />
                  </li>
                ))}
              </ul>
              <div
                className="mt-0 flex flex-wrap items-center gap-x-5 gap-y-2 pt-0"
                aria-hidden="true"
              >
                <Bar width="5rem" height="2.75rem" />
                <Bar width="5rem" height="2.75rem" />
                <Bar width="5rem" height="2.75rem" />
              </div>
            </div>
          </article>
        ))}
      </div>
    </LoadingStatus>
  );
}

export function PublicAboutSkeleton() {
  return (
    <LoadingStatus label="Loading About Me" className="w-full">
      <div className="grid gap-8 min-[900px]:grid-cols-2 min-[900px]:gap-10" aria-hidden="true">
        <div className="grid content-start gap-8">
          <section className="grid content-start gap-3">
            <Bar width="8rem" height="2rem" />
            <Bar width="91%" height="1.5rem" />
            <Bar width="82%" height="1.5rem" />
            <Bar width="63%" height="1.5rem" />
          </section>
          <section className="grid content-start gap-5">
            <Bar width="6rem" height="1.6rem" />
            <div className="grid gap-y-3">
              {[0, 1, 2, 3, 4, 5].map((item) => (
                <div className="flex items-center gap-3" key={item}>
                  <Bar width={`${5 + (item % 2)}rem`} height="1rem" />
                  <div className="flex flex-wrap gap-2">
                    <Bar className="rounded-md" width="4.5rem" height="1.75rem" />
                    <Bar className="rounded-md" width="5rem" height="1.75rem" />
                    {item % 2 === 0 && <Bar className="rounded-md" width="4rem" height="1.75rem" />}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
        <section className="grid content-start gap-5">
          <Bar width="9rem" height="1.6rem" />
          <div className="relative ms-[0.4rem] grid gap-9 border-s border-accent/40 ps-6">
            {[0, 1, 2].map((item) => (
              <div className="relative grid content-start gap-2 before:absolute before:-start-[1.95rem] before:top-[0.25rem] before:size-3 before:rounded-full before:border-2 before:border-accent before:bg-bg before:content-['']" key={item}>
                <Bar width="42%" height="1rem" />
                <Bar width="52%" height="1.2rem" />
                <Bar width="34%" height="0.9rem" />
                <div className="mt-1 grid gap-2">
                  <Bar width="96%" height="1.5rem" />
                  <Bar width="78%" height="1.5rem" />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </LoadingStatus>
  );
}

export function PublicContactSkeleton() {
  return (
    <LoadingStatus label="Loading contact details" className="grid gap-3">
      {[0, 1, 2].map((item) => (
        <div
          className="grid min-w-0 grid-cols-[3rem_minmax(0,1fr)] items-start gap-x-[0.65rem] gap-y-[0.15rem] py-[0.35rem]"
          key={item}
        >
          <Bar
            className="col-start-1 row-start-1 row-span-2 rounded-full"
            width="2.75rem"
            height="2.75rem"
          />
          <div className="grid min-w-0 gap-[0.15rem]">
            <Bar width={item === 0 ? "5rem" : "6rem"} height="1rem" />
            <Bar width={item === 0 ? "12rem" : "9rem"} height="1rem" />
          </div>
        </div>
      ))}
    </LoadingStatus>
  );
}

export function AdminProjectsSkeleton() {
  return (
    <LoadingStatus label="Loading projects" className="max-w-5xl">
      <ul
        className="m-0 grid grid-cols-2 items-stretch gap-3 p-0 list-none max-[639px]:grid-cols-1"
        aria-hidden="true"
      >
        {Array.from({ length: 4 }, (_, index) => (
          <li
            className="grid min-h-[8.5rem] min-w-0 grid-cols-[auto_minmax(0,1fr)] content-start items-start gap-3 rounded-[4px] border border-border bg-surface p-4 max-[639px]:gap-x-3 max-[639px]:gap-y-[0.6rem]"
            key={index}
          >
            <Bar className="row-span-2" width="2.75rem" height="2.75rem" />
            <div className="grid min-w-0 content-start gap-[0.8rem]">
              <Bar width="66%" height="1rem" />
              <Bar width="38%" height="0.8rem" />
            </div>
            <div className="col-span-full flex flex-wrap items-center justify-start gap-[0.4rem]">
              <Bar className="flex-none" width="4.5rem" height="2.5rem" />
              <Bar className="flex-none" width="4.5rem" height="2.5rem" />
            </div>
          </li>
        ))}
      </ul>
    </LoadingStatus>
  );
}

export function AdminProfileSkeleton() {
  return (
    <LoadingStatus label="Loading profile" className="grid max-w-[64rem] gap-5">
      <div className="grid grid-cols-2 items-stretch gap-5 max-[800px]:grid-cols-1">
        <section className="grid min-w-0 content-start gap-[0.85rem] rounded-[4px] border border-border bg-surface p-4">
          <Bar width="28%" height="1.5rem" />
          <Bar width="16%" height="1rem" />
          <Bar height="7rem" />
          <Bar width="9rem" height="2.75rem" />
        </section>
        <section className="grid min-w-0 content-start gap-[0.85rem] rounded-[4px] border border-border bg-surface p-4">
          <Bar width="22%" height="1.5rem" />
          <div className="grid grid-cols-2 items-start gap-3 max-[800px]:grid-cols-1">
            {[0, 1].map((item) => (
              <div
                className="grid min-w-0 content-start gap-3 rounded-[4px] border border-border p-[0.9rem]"
                key={item}
              >
                <div className="grid grid-cols-2 gap-3 max-[640px]:grid-cols-1">
                  <Bar height="2.75rem" />
                  <Bar height="2.75rem" />
                  <Bar className="col-span-full max-[640px]:col-auto" height="5rem" />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Bar width="5rem" height="2.75rem" />
                  <Bar width="5rem" height="2.75rem" />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className="grid min-w-0 content-start gap-[0.85rem] rounded-[4px] border border-border bg-surface p-4">
        <Bar width="18%" height="1.5rem" />
        <ol
          className="m-0 grid grid-cols-2 items-stretch gap-3 p-0 list-none max-[800px]:grid-cols-1"
          aria-hidden="true"
        >
          {[0, 1].map((item) => (
            <li
              className="grid min-w-0 content-start gap-3 rounded-[4px] border border-border p-[0.9rem]"
              key={item}
            >
              <div className="grid grid-cols-[2.75rem_minmax(0,1fr)] items-end gap-[0.65rem]">
                <Bar width="2.75rem" height="2.75rem" />
                <Bar height="2.75rem" />
              </div>
              {[0, 1].map((skill) => (
                <div
                  className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-[0.65rem] rounded-[4px] border border-border bg-bg p-3"
                  key={skill}
                >
                  <Bar width="2.75rem" height="2.75rem" />
                  <Bar height="2.75rem" />
                  <Bar width="4rem" height="2.75rem" />
                </div>
              ))}
              <Bar width="75%" height="2.75rem" />
            </li>
          ))}
        </ol>
      </section>
    </LoadingStatus>
  );
}

export function AdminContactSkeleton() {
  return (
    <LoadingStatus
      label="Loading contact"
      className="admin-contact-page grid gap-5 max-w-5xl"
    >
      <div
        className="flex flex-wrap gap-[0.35rem] border-b border-border"
        aria-hidden="true"
      >
        <Bar width="7rem" height="2.75rem" />
        <Bar width="10rem" height="2.75rem" />
      </div>
      <section aria-label="Messages">
        <Bar className="mb-4" width="7rem" height="1.5rem" />
        <ul className="grid gap-3 m-0 p-0 list-none" aria-hidden="true">
          {Array.from({ length: 3 }, (_, index) => (
            <li
              className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-[0.65rem] min-w-0 p-[0.85rem] border border-border rounded-[4px] bg-bg"
              key={index}
            >
              <div className="grid min-w-0 gap-[0.3rem]">
                <div className="flex justify-between gap-3">
                  <Bar width="42%" />
                  <Bar width="8rem" />
                </div>
                <Bar width="82%" />
                <Bar width="30%" height="0.85rem" />
              </div>
              <Bar width="5rem" height="2.75rem" />
            </li>
          ))}
        </ul>
      </section>
      <section aria-label="Contact methods" className="grid gap-4">
        <Bar width="10rem" height="1.5rem" />
        <ul className="grid gap-3 m-0 p-0 list-none" aria-hidden="true">
          {[0, 1].map((item) => (
            <li
              className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-start gap-3 min-w-0 p-[0.85rem] border border-border rounded-[4px] bg-bg max-[640px]:grid-cols-[2.75rem_minmax(0,1fr)]"
              key={item}
            >
              <Bar width="2.75rem" height="2.75rem" />
              <div className="grid grid-cols-2 gap-3 max-[640px]:grid-cols-1">
                <Bar height="2.75rem" />
                <Bar height="2.75rem" />
                <Bar height="2.75rem" />
                <Bar height="2.75rem" />
              </div>
              <div className="grid justify-items-end gap-3">
                <Bar width="5rem" height="1.5rem" />
                <Bar width="5rem" height="2.75rem" />
              </div>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap justify-between gap-3">
          <Bar width="10rem" height="2.75rem" />
          <Bar width="12rem" height="2.75rem" />
        </div>
      </section>
    </LoadingStatus>
  );
}

export function AdminEditorSkeleton({
  label = "Loading project editor",
}: { label?: string } = {}) {
  return (
    <LoadingStatus
      label={label}
      className="grid grid-cols-2 gap-4 max-w-5xl p-[clamp(1rem,3vw,1.5rem)] border border-border rounded-[4px] bg-surface max-[639px]:grid-cols-1"
    >
      <div className="grid content-start gap-[0.8rem]">
        <Bar width="45%" height="1rem" />
        <Bar height="2.75rem" />
        <Bar width="55%" height="1rem" />
        <Bar height="6rem" />
        <Bar width="50%" height="1rem" />
        <Bar height="6rem" />
      </div>
      <div className="grid content-start gap-[0.8rem]">
        <Bar width="42%" height="1.25rem" />
        <Bar height="9rem" />
        <Bar width="36%" height="1.25rem" />
        <Bar height="5rem" />
      </div>
    </LoadingStatus>
  );
}

export function AdminMediaSkeleton() {
  return (
    <LoadingStatus label="Loading project media" className="py-4">
      <ol
        className="admin-media-list m-0 grid list-none grid-cols-2 items-start gap-[0.85rem] p-0 max-[640px]:grid-cols-1"
        aria-hidden="true"
      >
        {[0, 1].map((item) => (
          <li
            className="admin-media-item grid grid-cols-[minmax(8rem,12rem)_minmax(0,1fr)] gap-4 p-[0.85rem] border border-border rounded-[4px] max-[640px]:grid-cols-1"
            key={item}
          >
            <Bar
              className="aspect-[4/3] w-full self-start bg-surface"
              height="auto"
            />
            <div className="grid content-start gap-[0.8rem]">
              <Bar width="38%" />
              <Bar height="2.5rem" />
              <Bar width="62%" height="2.5rem" />
            </div>
          </li>
        ))}
      </ol>
    </LoadingStatus>
  );
}

export function AdminMessageSkeleton() {
  return (
    <LoadingStatus label="Loading message" className="grid gap-4 max-w-5xl">
      <div className="grid min-w-0 content-start gap-[0.8rem] rounded-[4px] border border-border bg-surface p-4">
        <Bar width="40%" />
        <Bar width="24%" height="0.8rem" />
        <Bar height="8rem" />
      </div>
    </LoadingStatus>
  );
}
