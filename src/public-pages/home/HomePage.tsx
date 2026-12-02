import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { Link, useLocation } from "react-router-dom";
import { Reveal } from "./Reveal.tsx";
import { SectionLoadError } from "./SectionLoadError.tsx";
import { AboutContent, ProfilePortrait } from "../about/AboutSection.tsx";
import { ProjectsSection } from "../projects/ProjectsSection.tsx";
import { ContactSection } from "../contact/ContactSection.tsx";
import {
  CONTENT_SECTION_CLASSES,
  CONTENT_SECTION_HEADING_CLASSES,
} from "./section-classes.ts";
import {
  getCachedPublicAbout,
  getCachedPublicContact,
  getCachedPublicProjects,
} from "../../lib/public-content-cache.ts";
import { PublicAboutSkeleton } from "../../shared/components/Skeletons.tsx";

const SITE_OWNER_NAME = "Tekeste Birhanu";

const loadPublicProjects = () =>
  import("../../lib/public-content.ts").then(({ getPublicProjects }) =>
    getPublicProjects(),
  );
const loadPublicAbout = () =>
  import("../../lib/public-content.ts").then(({ getPublicAbout }) =>
    getPublicAbout(),
  );
const loadPublicContact = () =>
  import("../../lib/public-content.ts").then(({ getPublicContact }) =>
    getPublicContact(),
  );

const HERO_ROLE = "Full-Stack Web Developer";
const HERO_INTRO =
  "I learn by building projects, exploring AI-powered ideas, and turning concepts into practical digital experiences.";
const HERO_TECH_STACK = [
  "React",
  "Node.js",
  "Express",
  "TypeScript",
  "PostgreSQL",
];

function TechnologyIcon({ technology }: { technology: string }) {
  const commonProps = {
    className: "size-4 shrink-0 text-accent",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  if (technology === "React") {
    return (
      <svg {...commonProps}>
        <circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none" />
        <ellipse cx="12" cy="12" rx="9" ry="3.6" />
        <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" />
        <ellipse
          cx="12"
          cy="12"
          rx="9"
          ry="3.6"
          transform="rotate(120 12 12)"
        />
      </svg>
    );
  }

  if (technology === "TypeScript") {
    return (
      <svg {...commonProps}>
        <rect x="3.25" y="3.25" width="17.5" height="17.5" rx="2" />
        <path d="M7 10h6M10 10v7M14 16.5c.7.5 2.7.9 3.3-.1.8-1.5-3-1.3-2.8-3 .2-1.5 2.4-1.4 3.2-.8" />
      </svg>
    );
  }

  if (technology === "Express") {
    return (
      <svg {...commonProps}>
        <path d="M4 7h8M4 12h6M4 17h8M14 8l6 8M20 8l-6 8" />
      </svg>
    );
  }

  if (technology === "Node.js") {
    return (
      <svg {...commonProps}>
        <path d="m12 2.8 8 4.6v9.2l-8 4.6-8-4.6V7.4z" />
        <path d="M8.5 15.5v-7l7 7v-7" />
      </svg>
    );
  }

  return (
    <svg {...commonProps}>
      <ellipse cx="12" cy="6" rx="7.5" ry="3" />
      <path d="M4.5 6v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6M4.5 12v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6" />
    </svg>
  );
}

function useDeferredPublicContent<T>(
  load: () => Promise<T>,
  getCached: () => T | null,
  eager = false,
) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [data, setData] = useState<T | null>(getCached);
  const [shouldLoad, setShouldLoad] = useState(eager);
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (eager) return undefined;
    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window)) {
      setShouldLoad(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "500px 0px" },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [eager]);

  useEffect(() => {
    if (!shouldLoad) return undefined;
    let current = true;
    setError(null);
    load()
      .then((result) => {
        if (current) setData(result);
      })
      .catch((loadError) => {
        if (current) setError(loadError);
      });
    return () => {
      current = false;
    };
  }, [load, shouldLoad, attempt]);

  return {
    sectionRef,
    data,
    error,
    loading: shouldLoad && !data && !error,
    retry: () => setAttempt((value) => value + 1),
  };
}

export function HomePage() {
  const location = useLocation();
  const [scrollRestartKey, setScrollRestartKey] = useState(0);
  const [visibleRole, setVisibleRole] = useState(() =>
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? HERO_ROLE
      : "",
  );
  const projectsData = useDeferredPublicContent(
    loadPublicProjects,
    getCachedPublicProjects,
  );
  const aboutData = useDeferredPublicContent(
    loadPublicAbout,
    getCachedPublicAbout,
    true,
  );
  const contactData = useDeferredPublicContent(
    loadPublicContact,
    getCachedPublicContact,
  );

  useEffect(() => {
    const hero = document.getElementById("home");
    if (!hero || typeof IntersectionObserver === "undefined") return undefined;

    let hasLeftHero = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (!entry.isIntersecting) {
          hasLeftHero = true;
          return;
        }
        if (hasLeftHero) {
          hasLeftHero = false;
          setScrollRestartKey((key) => key + 1);
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (location.pathname !== "/") {
      setVisibleRole(HERO_ROLE);
      return undefined;
    }

    const isHomeEntry = location.hash === "" || location.hash === "#home";
    if (!isHomeEntry && scrollRestartKey === 0) {
      setVisibleRole(HERO_ROLE);
      return undefined;
    }

    const motionPreference = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    );
    if (motionPreference?.matches) {
      setVisibleRole(HERO_ROLE);
      return undefined;
    }

    setVisibleRole("");
    const characterDelay = 200;
    const startedAt = performance.now();
    let timer = 0;
    const updateTyping = () => {
      window.clearTimeout(timer);
      const typedCharacters = Math.min(
        HERO_ROLE.length,
        Math.floor((performance.now() - startedAt) / characterDelay),
      );
      setVisibleRole(HERO_ROLE.slice(0, typedCharacters));
      if (typedCharacters < HERO_ROLE.length)
        timer = window.setTimeout(updateTyping, characterDelay);
    };
    const resumeTyping = () => {
      if (document.visibilityState === "visible") updateTyping();
    };
    timer = window.setTimeout(updateTyping, characterDelay);
    document.addEventListener("visibilitychange", resumeTyping);
    const handleMotionPreferenceChange = (event: MediaQueryListEvent) => {
      if (!event.matches) return;
      window.clearTimeout(timer);
      setVisibleRole(HERO_ROLE);
    };
    motionPreference?.addEventListener("change", handleMotionPreferenceChange);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", resumeTyping);
      motionPreference?.removeEventListener(
        "change",
        handleMotionPreferenceChange,
      );
    };
  }, [location.hash, location.key, location.pathname, scrollRestartKey]);

  return (
    <>
      <section
        className="home-hero relative isolate grid min-h-[min(52rem,calc(100svh_-_6rem))] min-w-0 place-items-center px-2 pt-16 pb-20 min-[768px]:px-6 min-[768px]:pb-32 min-[1024px]:min-h-[calc(100svh_-_5.75rem)] min-[1024px]:pt-12 min-[1024px]:pb-28"
        id="home"
        aria-labelledby="home-title"
      >
        <div className="-translate-y-[22px] grid w-full min-w-0 max-w-[80rem] grid-cols-1 items-center justify-center gap-6 min-[640px]:gap-10 min-[900px]:grid-cols-[minmax(0,1fr)_minmax(12rem,18rem)] min-[900px]:gap-8 min-[1200px]:grid-cols-[minmax(0,52rem)_18rem] min-[1024px]:-translate-y-1">
          <div className="flex w-full min-w-0 flex-col items-start text-left min-[640px]:items-center min-[640px]:text-center min-[900px]:items-start min-[900px]:text-left">
            <h1
              className="hero-intro m-0 max-w-full text-balance font-mono text-[clamp(2rem,5.2vw,3.8rem)] font-bold leading-[1.08] tracking-[-0.06em] text-text [html.js-ready:not(.hero-intro-played)_&]:motion-safe:animate-home-hero-intro"
              style={{ "--intro-delay": "0ms" } as CSSProperties}
              id="home-title"
            >
              {SITE_OWNER_NAME}
            </h1>
            <p
              className="hero-intro mt-5 mb-0 font-mono text-[clamp(1.15rem,5vw,1.6rem)] font-semibold tracking-[-0.02em] text-accent-hover min-[640px]:text-[clamp(1.35rem,2.8vw,1.85rem)] [html.js-ready:not(.hero-intro-played)_&]:motion-safe:animate-home-hero-intro"
              style={{ "--intro-delay": "100ms" } as CSSProperties}
            >
              <span className="inline-block min-w-0 whitespace-normal bg-gradient-to-r from-accent to-sky-400 bg-clip-text text-transparent min-[640px]:min-w-[13ch] min-[640px]:whitespace-nowrap">
                {visibleRole}
                <span
                  className="hero-role-cursor ml-[0.2em] inline-block h-[0.9em] w-[2px] translate-y-[0.1em] bg-accent [animation:hero-cursor-blink_1s_steps(1,end)_infinite] motion-reduce:[animation:none]"
                  aria-hidden="true"
                />
              </span>
            </p>
            <p
              className="hero-intro mt-7 mb-0 max-w-[52ch] text-pretty text-base leading-[1.85] text-muted min-[640px]:text-lg [html.js-ready:not(.hero-intro-played)_&]:motion-safe:animate-home-hero-intro"
              style={{ "--intro-delay": "200ms" } as CSSProperties}
            >
              {HERO_INTRO}
            </p>
            <div
              className="hero-intro mt-8 flex w-full flex-row items-stretch justify-start gap-2 min-[400px]:w-auto min-[640px]:justify-center min-[900px]:justify-start [html.js-ready:not(.hero-intro-played)_&]:motion-safe:animate-home-hero-intro"
              style={{ "--intro-delay": "300ms" } as CSSProperties}
            >
              <Link
                className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-[4px] border border-accent bg-accent px-2 py-2 font-mono text-xs font-semibold text-on-accent no-underline transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-4 min-[400px]:flex-initial min-[400px]:gap-2 min-[400px]:px-4 min-[400px]:text-sm"
                to="/#projects"
              >
                View projects
                <svg
                  className="size-4"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 10h11m-4-4 4 4-4 4" />
                </svg>
              </Link>
              <a
                className="inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-[4px] border border-border bg-surface px-2 py-2 font-mono text-xs font-medium text-text no-underline transition-colors hover:border-control-border hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-4 min-[400px]:flex-initial min-[400px]:gap-2 min-[400px]:px-4 min-[400px]:text-sm"
                href="https://github.com/Tekeste-Birhanu"
                target="_blank"
                rel="noreferrer"
              >
                <svg
                  className="size-[18px] flex-none"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  focusable="false"
                  fill="currentColor"
                >
                  <path d="M12 .297a12 12 0 0 0-3.79 23.4c.6.11.82-.26.82-.58v-2.23c-3.34.73-4.04-1.42-4.04-1.42-.55-1.4-1.33-1.77-1.33-1.77-1.09-.75.08-.74.08-.74 1.2.08 1.83 1.24 1.83 1.24 1.07 1.83 2.8 1.3 3.49.99.11-.78.42-1.3.76-1.6-2.67-.3-5.47-1.34-5.47-5.95 0-1.32.47-2.39 1.24-3.23-.12-.3-.54-1.53.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.66 1.65.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.23 0 4.62-2.81 5.64-5.49 5.94.43.37.81 1.1.81 2.22v3.29c0 .32.22.69.83.57A12 12 0 0 0 12 .297Z" />
                </svg>
                My GitHub
              </a>
            </div>

            <ul
              className="hero-intro mt-5 mb-0 flex w-full min-w-0 list-none flex-wrap justify-start gap-2 p-0 min-[640px]:mt-7 min-[640px]:justify-center min-[900px]:justify-start [html.js-ready:not(.hero-intro-played)_&]:motion-safe:animate-home-hero-intro"
              style={{ "--intro-delay": "400ms" } as CSSProperties}
              onAnimationEnd={(event) => {
                if (event.animationName === "home-hero-intro")
                  document.documentElement.classList.add("hero-intro-played");
              }}
              aria-label="Tech stack"
            >
              {HERO_TECH_STACK.map((technology) => (
                <li
                  className="group inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-[4px] border border-border bg-surface px-2 py-1 font-mono text-xs leading-[1.35] text-muted transition-colors hover:border-control-border hover:bg-surface-subtle hover:text-text [overflow-wrap:anywhere] min-[640px]:min-h-9 min-[640px]:gap-2 min-[640px]:px-3 min-[640px]:py-1.5 min-[640px]:text-sm"
                  key={technology}
                >
                  <TechnologyIcon technology={technology} />
                  {technology}
                </li>
              ))}
            </ul>
            <Link
              className="mt-2 inline-flex size-10 items-center justify-center self-center rounded-full text-accent no-underline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 min-[640px]:mt-6 min-[768px]:hidden"
              to="/#projects"
              aria-label="Explore my work"
            >
              <span className="text-2xl leading-none motion-safe:animate-hero-scroll-bounce" aria-hidden="true">↓</span>
            </Link>
          </div>
          <div className="order-first mx-auto w-full max-w-[9rem] min-[640px]:max-w-[11rem] min-[900px]:order-last min-[900px]:max-w-[18rem] min-[900px]:-translate-y-6">
            <ProfilePortrait
              photoUrl={aboutData.data?.profile.photoUrl ?? ""}
            />
          </div>
        </div>
        <Link
          className="hero-scroll-cue absolute bottom-3 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-accent [font-family:var(--font-mono)] text-sm tracking-[0.08em] no-underline [transition:opacity_180ms_ease,visibility_0s_linear_180ms] min-[768px]:flex min-[768px]:bottom-6 [@media(max-height:639px)]:hidden [html.has-scrolled-past-hero_&]:pointer-events-none [html.has-scrolled-past-hero_&]:invisible [html.has-scrolled-past-hero_&]:opacity-0 underline-offset-[0.2em] motion-reduce:[transition:none] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
          to="/#projects"
          aria-label="Go to Featured Projects"
        >
          <span
            className="text-xl leading-none motion-safe:animate-hero-scroll-bounce"
            aria-hidden="true"
          >
            ↓
          </span>
          <span className="hidden min-[768px]:inline">Explore my work</span>
        </Link>
      </section>
      <ProjectsSection
        sectionRef={projectsData.sectionRef}
        projects={projectsData.data}
        loading={projectsData.loading}
        error={projectsData.error}
        onRetry={projectsData.retry}
      />
      <section
        className={CONTENT_SECTION_CLASSES}
        id="about"
        aria-labelledby="about-title"
        ref={aboutData.sectionRef}
      >
        {!aboutData.data && !aboutData.loading && (
          <Reveal
            as="h2"
            className={CONTENT_SECTION_HEADING_CLASSES}
            id="about-title"
          >
            About Me
          </Reveal>
        )}
        {aboutData.loading && <PublicAboutSkeleton />}
        {Boolean(aboutData.error) && !aboutData.data && (
          <SectionLoadError label="About Me" onRetry={aboutData.retry} />
        )}
        {aboutData.data && (
          <AboutContent
            profile={aboutData.data.profile}
            experience={aboutData.data.experience}
            categories={aboutData.data.skillCategories}
          />
        )}
      </section>
      <section
        className={CONTENT_SECTION_CLASSES}
        id="contact"
        aria-labelledby="contact-title"
        ref={contactData.sectionRef}
      >
        <Reveal
          as="h2"
          className={CONTENT_SECTION_HEADING_CLASSES}
          id="contact-title"
        >
          Contact Me
        </Reveal>
        <ContactSection
          methods={contactData.data ?? []}
          methodsLoading={contactData.loading}
          methodsError={contactData.error}
          methodsAvailable={contactData.data !== null}
          onRetryMethods={contactData.retry}
        />
      </section>
    </>
  );
}
