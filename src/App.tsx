import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useToast } from "./toast.tsx";
import {
  getCachedPublicAbout,
  getCachedPublicContact,
  getCachedPublicProjects,
} from "./lib/public-content-cache.ts";
import { NotFoundPage, LoadingPage } from "./public-page-states.tsx";
import { ContactMethodIcon } from "./contact-method-icon.tsx";
import { MobileNavigation } from "./mobile-navigation.tsx";
import {
  PublicAboutSkeleton,
  PublicContactSkeleton,
  PublicProjectsSkeleton,
} from "./skeletons.tsx";
import type {
  PublicAboutData,
  PublicContactMethod,
  PublicProjectCard,
} from "./types/content.ts";

const ProjectDetailPage = lazy(() => import("./project-detail-page.tsx"));
const CONTENT_SECTION_CLASSES =
  "mt-0 border-t border-border pt-10 pb-[clamp(4rem,6vw,6rem)] min-[768px]:pt-12 scroll-mt-[calc(var(--nav-height)_+_8px)]";
const PROJECT_SECTION_CLASSES = CONTENT_SECTION_CLASSES;
const CONTENT_SECTION_HEADING_CLASSES =
  "mt-0 mb-7 max-w-none text-[clamp(1.65rem,3vw,2rem)] font-semibold tracking-[-0.035em] text-text";
const loadPublicProjects = () =>
  import("./lib/public-content.ts").then(({ getPublicProjects }) =>
    getPublicProjects(),
  );
const loadPublicAbout = () =>
  import("./lib/public-content.ts").then(({ getPublicAbout }) =>
    getPublicAbout(),
  );
const loadPublicContact = () =>
  import("./lib/public-content.ts").then(({ getPublicContact }) =>
    getPublicContact(),
  );

const SITE_OWNER_NAME = "Tekeste Birhanu";
const HERO_ROLE = "Web Developer";
const HERO_INTRO =
  "Learning by building, growing with every project, and exploring new ways to create smarter digital experiences – from building intuitive interfaces to exploring AI-powered solutions.";
const HERO_TECH_STACK = [
  "React",
  "TypeScript",
  "Express",
  "Node.js",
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

const navigation = [
  { label: "Home", to: "/#home", section: "home", icon: "home" },
  {
    label: "Projects",
    to: "/#projects",
    section: "projects",
    icon: "projects",
  },
  { label: "About", to: "/#about", section: "about", icon: "about" },
  { label: "Contact", to: "/#contact", section: "contact", icon: "contact" },
] as const;

type NavigationIconName = (typeof navigation)[number]["icon"];
function getScrollBehavior() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
}

function NavigationIcon({ name }: { name: NavigationIconName }) {
  const shape = (
    {
      home: (
        <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />
      ),
      projects: (
        <>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M3 9h18M8 4v5" />
        </>
      ),
      about: (
        <>
          <circle cx="12" cy="8" r="3.5" />
          <path d="M4.5 21a7.5 7.5 0 0 1 15 0" />
        </>
      ),
      contact: (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m4 7 8 6 8-6" />
        </>
      ),
    } satisfies Record<NavigationIconName, ReactNode>
  )[name];

  return (
    <svg
      className="navigation-icon block size-[1.15rem] shrink-0"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {shape}
    </svg>
  );
}

function SiteHeader() {
  const location = useLocation();
  const [activeSection, setActiveSection] = useState<string | null>("home");
  const pendingSectionRef = useRef<string | null>(null);

  useEffect(() => {
    if (location.pathname !== "/") {
      pendingSectionRef.current = null;
      setActiveSection(
        location.pathname.startsWith("/projects/") ? "projects" : null,
      );
      document.documentElement.classList.remove("has-scrolled-past-hero");
      return undefined;
    }

    const hashSection = location.hash.slice(1);
    const requestedSection = navigation.some(
      ({ section }) => section === hashSection,
    )
      ? hashSection
      : null;
    pendingSectionRef.current = requestedSection;
    setActiveSection(requestedSection ?? "home");

    const updateScrollChrome = () => {
      document.documentElement.classList.toggle(
        "has-scrolled-past-hero",
        window.scrollY > 100,
      );
    };

    updateScrollChrome();
    window.addEventListener("scroll", updateScrollChrome, { passive: true });
    window.addEventListener("resize", updateScrollChrome);
    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSections = entries.filter((entry) => entry.isIntersecting);
        const requestedVisible = visibleSections.find(
          (entry) => entry.target.id === pendingSectionRef.current,
        );
        if (requestedVisible) pendingSectionRef.current = null;
        if (pendingSectionRef.current) return;
        const current = visibleSections.sort(
          (left, right) => right.intersectionRatio - left.intersectionRatio,
        )[0];
        if (current) setActiveSection(current.target.id);
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    navigation.forEach(({ section }) => {
      const element = document.getElementById(section);
      if (element) observer.observe(element);
    });
    return () => {
      window.removeEventListener("scroll", updateScrollChrome);
      window.removeEventListener("resize", updateScrollChrome);
      observer.disconnect();
    };
  }, [location.pathname, location.hash]);

  return (
    <>
      <MobileNavigation
        brandTo="/#home"
        brandLabel="Tekeste Birhanu — home"
        items={navigation.map(({ label, to, section }) => ({
          id: section,
          label,
          to,
        }))}
        activeId={activeSection}
        resetKey={location.key}
        onItemClick={(event, item) => {
          setActiveSection(item.id);
          if (location.pathname !== "/" || location.hash !== item.to.slice(1)) {
            pendingSectionRef.current = item.id;
            return;
          }
          pendingSectionRef.current = null;
          event.preventDefault();
          requestAnimationFrame(() => {
            if (item.id === "home")
              window.scrollTo({ top: 0, behavior: getScrollBehavior() });
            else
              document
                .getElementById(item.id)
                ?.scrollIntoView({
                  behavior: getScrollBehavior(),
                  block: "start",
                });
          });
        }}
      />
      <nav
        className="site-navigation fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-20 mx-auto hidden min-[1024px]:flex w-[min(100%_-_2rem,72rem)] max-w-[calc(100vw_-_1rem)] -translate-x-1/2 items-center gap-1 rounded-full border border-[color-mix(in_srgb,var(--color-accent)_45%,var(--color-border))] bg-surface px-[0.55rem] py-[0.45rem] shadow-[0_0.25rem_0.9rem_var(--color-shadow)] max-[1023px]:mx-0 max-[1023px]:w-auto min-[1024px]:top-0 min-[1024px]:right-auto min-[1024px]:bottom-auto min-[1024px]:left-1/2 min-[1024px]:h-[4.25rem] min-[1024px]:justify-center min-[1024px]:border-0 min-[1024px]:rounded-none min-[1024px]:bg-[color-mix(in_srgb,var(--color-bg)_92%,transparent)] min-[1024px]:p-0 min-[1024px]:shadow-none min-[1024px]:backdrop-blur-[6px]"
        id="primary-navigation"
        aria-label="Main navigation"
      >
        <div className="site-navigation-links flex items-center gap-1 min-[1024px]:gap-[clamp(1.25rem,3vw,2.5rem)]">
          {navigation.map(({ label, to, section, icon }) => (
            <Link
              key={to}
              to={to}
              className={`nav-link flex w-[clamp(3.25rem,5vw,3.75rem)] min-w-[44px] h-[3.25rem] min-h-[44px] flex-[0_0_auto] flex-col items-center justify-center gap-[0.08rem] rounded-xl text-text no-underline [transition:transform_150ms_ease,background-color_150ms_ease,color_150ms_ease] hover:text-accent focus-visible:outline-[3px] focus-visible:outline-accent focus-visible:outline-offset-[3px] max-[639px]:w-[3.25rem] max-[639px]:h-[3.15rem] min-[1024px]:w-auto min-[1024px]:h-auto min-[1024px]:px-0 min-[1024px]:pt-[0.45rem] min-[1024px]:pb-[0.35rem] min-[1024px]:rounded-none min-[1024px]:[&_.navigation-icon-wrap]:hidden min-[1024px]:[&_.nav-link-label]:border-b-2 min-[1024px]:[&_.nav-link-label]:border-b-transparent min-[1024px]:[&_.nav-link-label]:pb-[0.2rem] min-[1024px]:[&_.nav-link-label]:text-[0.95rem] min-[1024px]:[&_.nav-link-label]:tracking-[0.04em] min-[1024px]:[&_.nav-link-label]:uppercase [&:hover_.navigation-icon-wrap]:-translate-y-[2px] [&.is-active_.navigation-icon-wrap]:border-border [&.is-active_.navigation-icon-wrap]:bg-accent [&.is-active_.navigation-icon-wrap]:text-on-accent [&.is-active_.nav-link-label]:text-accent min-[1024px]:[&.is-active_.nav-link-label]:border-b-accent underline-offset-[0.2em]${activeSection === section ? " is-active" : ""}`}
              aria-label={label}
              aria-current={activeSection === section ? "location" : undefined}
              title={label}
              onClick={(event) => {
                setActiveSection(section);
                if (
                  location.pathname !== "/" ||
                  location.hash !== `#${section}`
                ) {
                  pendingSectionRef.current = section;
                  return;
                }
                pendingSectionRef.current = null;
                event.preventDefault();
                const behavior = getScrollBehavior();
                if (section === "home")
                  window.scrollTo({ top: 0, left: 0, behavior });
                else
                  document
                    .getElementById(section)
                    ?.scrollIntoView({ behavior, block: "start" });
              }}
            >
              <span className="navigation-icon-wrap grid w-[2.15rem] h-[2.15rem] place-items-center rounded-full border-2 border-border bg-bg [transition:transform_150ms_ease,background-color_150ms_ease,color_150ms_ease] max-[639px]:w-[2.05rem] max-[639px]:h-[2.05rem]">
                <NavigationIcon name={icon} />
              </span>
              <span className="nav-link-label text-sm font-semibold tracking-[0.015em] leading-none">
                {label}
              </span>
            </Link>
          ))}
        </div>
      </nav>
    </>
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

function SectionLoadError({
  label,
  onRetry,
}: {
  label: string;
  onRetry: () => void;
}) {
  return (
    <div
      className="public-section-error flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-border bg-surface p-5"
      role="alert"
    >
      <div className="min-w-0">
        <p className="m-0 font-medium text-text">
          {label} couldn’t load right now.
        </p>
        <p className="mt-1 mb-0 text-sm text-muted">
          Please try again in a moment.
        </p>
      </div>
      <button
        className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-[4px] border border-border bg-bg px-4 py-2 font-mono text-sm font-medium text-text transition-colors hover:border-control-border hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
        type="button"
        onClick={onRetry}
      >
        Retry
      </button>
    </div>
  );
}

type RevealProps = {
  as?: "div" | "section" | "article" | "h1" | "h2" | "h3";
  className?: string;
  delay?: number;
  id?: string;
  children?: ReactNode;
  style?: CSSProperties;
};

function Reveal({
  as: Element = "div",
  className = "",
  delay = 0,
  ...props
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    const motionAllowed =
      window.matchMedia?.("(prefers-reduced-motion: no-preference)")?.matches ??
      false;
    if (!element || !motionAllowed) {
      return undefined;
    }

    let observer: IntersectionObserver | undefined;
    let fallbackTimer: number | undefined;
    const reveal = () => {
      element.classList.add("is-revealed");
      element.inert = false;
      observer?.unobserve(element);
      if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer);
    };

    if (typeof IntersectionObserver === "undefined") {
      reveal();
      return undefined;
    }

    element.inert = true;
    observer = new IntersectionObserver(
      (entries) => {
        if (
          entries.some(
            (entry) => entry.isIntersecting && entry.intersectionRatio >= 0.15,
          )
        ) {
          reveal();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -10% 0px" },
    );

    const bounds = element.getBoundingClientRect();
    const visibleBottom = window.innerHeight * 0.9;
    const visibleHeight = Math.max(
      0,
      Math.min(bounds.bottom, visibleBottom) - Math.max(bounds.top, 0),
    );
    const visibleWidth = Math.max(
      0,
      Math.min(bounds.right, window.innerWidth) - Math.max(bounds.left, 0),
    );
    const visibleArea = visibleWidth * visibleHeight;
    const elementArea = bounds.width * bounds.height;
    if (elementArea > 0 && visibleArea / elementArea >= 0.15) {
      reveal();
    } else {
      observer.observe(element);
      fallbackTimer = window.setTimeout(reveal, 1600);
    }

    return () => {
      observer?.disconnect();
      if (fallbackTimer !== undefined) window.clearTimeout(fallbackTimer);
    };
  }, []);

  return (
    <Element
      {...props}
      ref={(node: HTMLElement | null) => {
        ref.current = node;
      }}
      className={`scroll-reveal ${className} motion-safe:[html.js-ready_&]:opacity-0 motion-safe:[html.js-ready_&]:translate-y-[30px] motion-safe:[html.js-ready_&]:blur-[6px] motion-safe:[html.js-ready_&.is-revealed]:opacity-100 motion-safe:[html.js-ready_&.is-revealed]:translate-y-0 motion-safe:[html.js-ready_&.is-revealed]:blur-none motion-safe:[html.js-ready_&.is-revealed]:[transition:opacity_700ms_ease-out_var(--reveal-delay,0ms),transform_700ms_ease-out_var(--reveal-delay,0ms),filter_700ms_ease-out_var(--reveal-delay,0ms)]`.trim()}
      style={
        { "--reveal-delay": `${delay}ms`, ...props.style } as CSSProperties
      }
    />
  );
}

function HomePage() {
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
  );
  const contactData = useDeferredPublicContent(
    loadPublicContact,
    getCachedPublicContact,
  );

  useEffect(() => {
    const hero = document.getElementById("home");
    if (!hero || typeof IntersectionObserver === "undefined")
      return undefined;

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
    const isHomeEntry =
      location.pathname === "/" &&
      (location.hash === "" || location.hash === "#home");
    if (!isHomeEntry) return undefined;

    const motionPreference = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    );
    if (motionPreference?.matches) {
      setVisibleRole(HERO_ROLE);
      return undefined;
    }

    setVisibleRole("");
    let typedCharacters = 0;
    const timer = window.setInterval(() => {
      typedCharacters += 1;
      setVisibleRole(HERO_ROLE.slice(0, typedCharacters));
      if (typedCharacters >= HERO_ROLE.length) window.clearInterval(timer);
    }, 200);
    const handleMotionPreferenceChange = (event: MediaQueryListEvent) => {
      if (!event.matches) return;
      window.clearInterval(timer);
      setVisibleRole(HERO_ROLE);
    };
    motionPreference?.addEventListener("change", handleMotionPreferenceChange);

    return () => {
      window.clearInterval(timer);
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
        <div className="flex w-full min-w-0 max-w-[56rem] flex-col items-start text-left min-[640px]:items-center min-[640px]:text-center">
          <h1
            className="hero-intro m-0 max-w-full text-balance font-mono text-[clamp(2rem,5.5vw,4.1rem)] font-bold leading-[1.08] tracking-[-0.06em] text-text [html.js-ready:not(.hero-intro-played)_&]:motion-safe:animate-home-hero-intro"
            style={{ "--intro-delay": "0ms" } as CSSProperties}
            id="home-title"
          >
            {SITE_OWNER_NAME}
          </h1>
          <p
            className="hero-intro mt-5 mb-0 font-mono text-[clamp(1.35rem,2.8vw,1.85rem)] font-semibold tracking-[-0.02em] text-accent-hover [html.js-ready:not(.hero-intro-played)_&]:motion-safe:animate-home-hero-intro"
            style={{ "--intro-delay": "100ms" } as CSSProperties}
          >
            <span className="inline-block min-w-[13ch] whitespace-nowrap bg-gradient-to-r from-accent to-sky-400 bg-clip-text text-transparent">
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
            className="hero-intro mt-8 flex w-full flex-col items-stretch justify-start gap-3 min-[400px]:w-auto min-[400px]:flex-row min-[640px]:justify-center [html.js-ready:not(.hero-intro-played)_&]:motion-safe:animate-home-hero-intro"
            style={{ "--intro-delay": "300ms" } as CSSProperties}
          >
            <Link
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[4px] border border-accent bg-accent px-4 py-2 font-mono text-sm font-semibold text-on-accent no-underline transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-4"
              to="/#projects"
            >
              View projects
              <svg
                className="size-4"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 10h14m-5-5 5 5-5 5" />
              </svg>
            </Link>
            <a
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[4px] border border-border bg-surface px-4 py-2 font-mono text-sm font-medium text-text no-underline transition-colors hover:border-control-border hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-4"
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
              View my GitHub
            </a>
          </div>

          <ul
            className="hero-intro mt-7 mb-0 flex w-full min-w-0 list-none flex-wrap justify-start gap-2 p-0 min-[640px]:justify-center [html.js-ready:not(.hero-intro-played)_&]:motion-safe:animate-home-hero-intro"
            style={{ "--intro-delay": "400ms" } as CSSProperties}
            onAnimationEnd={(event) => {
              if (event.animationName === "home-hero-intro")
                document.documentElement.classList.add("hero-intro-played");
            }}
            aria-label="Tech stack"
          >
            {HERO_TECH_STACK.map((technology) => (
              <li
                className="group inline-flex min-h-9 max-w-full items-center gap-2 rounded-[4px] border border-border bg-surface px-3 py-1.5 font-mono text-sm leading-[1.35] text-muted transition-colors hover:border-control-border hover:bg-surface-subtle hover:text-text [overflow-wrap:anywhere]"
                key={technology}
              >
                <TechnologyIcon technology={technology} />
                {technology}
              </li>
            ))}
          </ul>
        </div>
        <Link
          className="hero-scroll-cue absolute bottom-3 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-accent [font-family:var(--font-mono)] text-sm tracking-[0.08em] no-underline [transition:opacity_180ms_ease,visibility_0s_linear_180ms] min-[768px]:bottom-6 min-[768px]:flex [@media(max-height:639px)]:hidden [html.has-scrolled-past-hero_&]:pointer-events-none [html.has-scrolled-past-hero_&]:invisible [html.has-scrolled-past-hero_&]:opacity-0 underline-offset-[0.2em] motion-reduce:[transition:none] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
          to="/#projects"
          aria-label="Go to Featured Projects"
        >
          <span
            className="text-xl leading-none motion-safe:animate-hero-scroll-bounce"
            aria-hidden="true"
          >
            ↓
          </span>
          <span>Explore my work</span>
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

interface ContactSectionProps {
  methods: PublicContactMethod[];
  methodsLoading: boolean;
  methodsError: unknown;
  methodsAvailable: boolean;
  onRetryMethods: () => void;
}
type ContactFieldErrors = Partial<Record<"email" | "message", string>>;

function ContactSection({
  methods,
  methodsLoading,
  methodsError,
  methodsAvailable,
  onRetryMethods,
}: ContactSectionProps) {
  const [visitorEmail, setVisitorEmail] = useState("");
  const [message, setMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ContactFieldErrors>({});
  const toast = useToast();
  const [sending, setSending] = useState(false);
  const emailMethod = methods.find((method) => method.icon === "email");
  const fallbackEmail = emailMethod?.href.startsWith("mailto:")
    ? emailMethod.href.slice(7)
    : "";
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalizedEmail = visitorEmail.trim();
    const normalizedMessage = message.trim();
    const nextErrors: ContactFieldErrors = {};
    if (
      !normalizedEmail ||
      normalizedEmail.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      nextErrors.email = "Enter a valid email address (up to 254 characters).";
    }
    const messageLength = Array.from(normalizedMessage).length;
    if (!normalizedMessage) nextErrors.message = "Enter a message.";
    else if (messageLength > 5000)
      nextErrors.message = "Keep your message to 5,000 characters or fewer.";
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      document
        .getElementById(nextErrors.email ? "contact-email" : "contact-message")
        ?.focus();
      return;
    }

    setSending(true);
    try {
      const { submitContactMessage } = await import("./lib/contact-submit.ts");
      await submitContactMessage(normalizedEmail, normalizedMessage);
      setVisitorEmail("");
      setMessage("");
      setFieldErrors({});
      toast(
        "success",
        "Your message has been saved. Thank you for reaching out.",
      );
    } catch {
      toast(
        "error",
        fallbackEmail
          ? `Your message could not be saved. Please try again or email ${fallbackEmail} instead.`
          : "Your message could not be saved. Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 items-stretch gap-6 min-[768px]:grid-cols-2">
      <Reveal
        as="section"
        delay={0}
        className="grid h-full min-w-0 content-start gap-[0.85rem] rounded-[4px] border border-border bg-surface p-4"
        aria-label="Contact methods"
      >
        {methodsLoading ? (
          <PublicContactSkeleton />
        ) : methodsError && !methodsAvailable ? (
          <SectionLoadError label="Contact details" onRetry={onRetryMethods} />
        ) : methods.length ? (
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] gap-x-6 gap-y-3 p-0">
            {methods.map((method) => (
              <li
                className="grid min-w-0 grid-cols-[3rem_minmax(0,1fr)] grid-rows-[auto_auto] items-start gap-x-[0.65rem] gap-y-[0.15rem] py-[0.35rem]"
                key={method.id}
              >
                <span className="col-start-1 row-span-2 mt-[0.15rem] inline-grid h-[2.75rem] w-[2.75rem] place-items-center rounded-full border border-[color-mix(in_srgb,var(--color-accent)_28%,var(--color-border))] bg-[color-mix(in_srgb,var(--color-accent)_7%,var(--color-surface))] text-accent">
                  <ContactMethodIcon icon={method.icon} />
                </span>
                <span className="font-semibold">{method.label}</span>
                <a
                  className="col-start-2 inline-flex min-h-11 min-w-0 items-center [overflow-wrap:anywhere] text-accent underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                  href={method.href}
                  target={method.href.startsWith("http") ? "_blank" : undefined}
                  rel={
                    method.href.startsWith("http") ? "noreferrer" : undefined
                  }
                >
                  {method.value}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-8 border-t border-border py-4 text-muted mb-4">
            Contact details aren’t available yet.
          </p>
        )}
      </Reveal>
      <Reveal
        as="section"
        delay={100}
        className="grid h-full min-w-0 content-start gap-[0.85rem] rounded-[4px] border border-border bg-surface p-4"
        aria-labelledby="contact-form-title"
      >
        <h3
          className="m-0 text-[1.1rem] font-mono font-medium leading-[1.25] text-text"
          id="contact-form-title"
        >
          Send a message
        </h3>
        <form
          className="grid gap-[0.55rem]"
          onSubmit={(event) => void handleSubmit(event)}
          noValidate
        >
          <label
            className="mt-[0.3rem] font-mono text-[0.9rem]"
            htmlFor="contact-email"
          >
            Your email
          </label>
          <input
            id="contact-email"
            className="min-h-11 min-w-0 w-full rounded-[4px] border border-control-border bg-bg px-[0.7rem] py-[0.6rem] text-text [font:inherit] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            type="email"
            autoComplete="email"
            maxLength={254}
            value={visitorEmail}
            required
            disabled={sending}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? "contact-email-error" : undefined
            }
            onChange={(event) => {
              setVisitorEmail(event.target.value);
              setFieldErrors((current) => ({ ...current, email: "" }));
            }}
          />
          {fieldErrors.email && (
            <p
              className="m-0 text-[0.9rem] text-error"
              id="contact-email-error"
            >
              {fieldErrors.email}
            </p>
          )}
          <label
            className="mt-[0.3rem] font-mono text-[0.9rem]"
            htmlFor="contact-message"
          >
            Message
          </label>
          <textarea
            id="contact-message"
            className="min-h-28 min-w-0 w-full resize-y rounded-[4px] border border-control-border bg-bg px-[0.7rem] py-[0.6rem] text-text [font:inherit] disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            rows={4}
            value={message}
            required
            disabled={sending}
            aria-invalid={Boolean(fieldErrors.message)}
            aria-describedby={
              fieldErrors.message
                ? "contact-message-error"
                : "contact-message-count"
            }
            onChange={(event) => {
              setMessage(event.target.value);
              setFieldErrors((current) => ({ ...current, message: "" }));
            }}
          />
          {fieldErrors.message && (
            <p
              className="m-0 text-[0.9rem] text-error"
              id="contact-message-error"
            >
              {fieldErrors.message}
            </p>
          )}
          <p
            className="m-0 justify-self-end text-sm text-muted"
            id="contact-message-count"
          >
            {Array.from(message).length} / 5,000
          </p>
          <button
            className="min-h-[44px] px-4 py-[0.55rem] border border-accent rounded-[4px] font-mono cursor-pointer mt-[0.35rem] justify-self-center bg-accent text-on-accent no-underline hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            type="submit"
            disabled={sending}
          >
            {sending ? "Sending…" : "Send message"}
          </button>
        </form>
      </Reveal>
    </div>
  );
}

interface ProjectsSectionProps {
  sectionRef: React.RefObject<HTMLElement | null>;
  projects: PublicProjectCard[] | null;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
}

function ProjectsSection({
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
                {technology}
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

function Skills({
  categories,
}: {
  categories: PublicAboutData["skillCategories"];
}) {
  const populatedCategories = categories.filter(
    (category) => category.skills.length > 0,
  );
  if (populatedCategories.length === 0) return null;
  const columns = Math.min(populatedCategories.length, 6);
  const columnGap = Math.max(6, 24 - (columns - 1) * 3);
  return (
    <div
      className="mt-0 grid grid-cols-2 gap-y-6 [column-gap:var(--skills-column-gap)] min-[1024px]:[grid-template-columns:repeat(var(--skills-columns),minmax(0,1fr))]"
      style={
        {
          "--skills-columns": columns,
          "--skills-column-gap": `${columnGap}px`,
        } as CSSProperties
      }
    >
      {populatedCategories.map((category, index) => (
        <Reveal
          as="div"
          delay={index * 100}
          className="min-w-0"
          key={category.id}
        >
          <h4 className="m-0 font-mono font-bold text-accent-hover [overflow-wrap:anywhere]">
            {category.name}
          </h4>
          <ul className="mt-2 mb-0 grid list-disc gap-1 pl-5 font-normal text-muted [overflow-wrap:anywhere]">
            {category.skills.map((skill) => (
              <li key={skill.id}>{skill.name}</li>
            ))}
          </ul>
        </Reveal>
      ))}
    </div>
  );
}

function AboutContent({
  profile,
  experience,
  categories,
}: {
  profile: PublicAboutData["profile"];
  experience: PublicAboutData["experience"];
  categories: PublicAboutData["skillCategories"];
}) {
  const fallbackPhotoUrl = "/profile-placeholder.jpg";
  const [portraitUrl, setPortraitUrl] = useState(
    profile.photoUrl || fallbackPhotoUrl,
  );
  const [portraitVisible, setPortraitVisible] = useState(true);
  useEffect(() => {
    setPortraitUrl(profile.photoUrl || fallbackPhotoUrl);
    setPortraitVisible(true);
  }, [profile.photoUrl]);
  const hasPortrait = portraitVisible && Boolean(portraitUrl);
  const hasSkills = categories.some((category) => category.skills.length > 0);
  const hasExperience = experience.length > 0;
  return (
    <div className="about-content grid gap-8 leading-relaxed">
      <div
        className={`grid grid-cols-1 items-center gap-8${hasPortrait ? " min-[640px]:grid-cols-[minmax(0,1fr)_minmax(10rem,15rem)] min-[1024px]:gap-12" : ""}`}
      >
        <Reveal as="div" className="m-0">
          <h2
            id="about-title"
            className="m-0 mb-6 max-w-none font-mono text-[clamp(1.65rem,3vw,2rem)] font-semibold tracking-[-0.035em] text-text"
          >
            About Me
          </h2>
          {profile.intro && (
            <p className="m-0 max-w-[65ch] whitespace-pre-wrap text-lg leading-relaxed text-muted [overflow-wrap:anywhere]">
              {profile.intro}
            </p>
          )}
        </Reveal>
        {hasPortrait && (
          <Reveal
            as="div"
            className="m-0 w-full max-w-[15rem] justify-self-center min-[640px]:justify-self-end"
          >
            <img
              className="aspect-square w-full rounded-full border-4 border-accent object-cover outline outline-1 outline-border outline-offset-4"
              src={portraitUrl}
              alt="Portrait of Tekeste Birhanu"
              onError={() => {
                if (portraitUrl !== fallbackPhotoUrl)
                  setPortraitUrl(fallbackPhotoUrl);
                else setPortraitVisible(false);
              }}
            />
          </Reveal>
        )}
      </div>
      {hasSkills && (
        <section className="grid gap-5" aria-labelledby="skills-title">
          <Reveal
            as="h3"
            className="m-0 font-mono text-[1.3rem] font-semibold leading-[1.25] text-accent"
            id="skills-title"
          >
            Skills
          </Reveal>
          <Skills categories={categories} />
        </section>
      )}
      {hasExperience && (
        <section
          className="grid gap-5 border-t border-border pt-6"
          aria-labelledby="experience-title"
        >
          <Reveal
            as="h3"
            className="m-0 font-mono text-[1.3rem] font-semibold leading-[1.25] text-accent"
            id="experience-title"
          >
            Experience
          </Reveal>
          <div className="relative ms-[0.4rem] grid gap-6 border-s border-border ps-6">
            {experience.map((entry, index) => (
              <Reveal
                as="article"
                delay={index * 100}
                className="relative min-w-0 before:absolute before:-start-[1.95rem] before:top-[0.25rem] before:size-3 before:rounded-full before:border-2 before:border-accent before:bg-bg before:content-['']"
                key={entry.id}
              >
                <h4 className="m-0 font-mono font-semibold leading-[1.3] text-text">
                  {entry.role}
                </h4>
                <p className="mt-1 mb-0 text-muted">{entry.organization}</p>
                {entry.date_range && (
                  <p className="mt-1 mb-0 font-mono text-base leading-[1.4] text-muted">
                    {entry.date_range}
                  </p>
                )}
                {entry.description && (
                  <p className="mt-2 mb-0 max-w-[70ch] line-clamp-3 whitespace-pre-wrap text-muted">
                    {entry.description}
                  </p>
                )}
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function App() {
  const location = useLocation();
  const previousPathnameRef = useRef(location.pathname);
  const instantScrollLocationKeyRef = useRef<string | null>(null);

  useLayoutEffect(() => {
    document.documentElement.classList.add("js-ready");
  }, []);

  useLayoutEffect(() => {
    if (location.pathname === "/") return;
    window.scrollTo(0, 0);
  }, [location.key, location.pathname]);

  useEffect(() => {
    const previousPathname = previousPathnameRef.current;
    previousPathnameRef.current = location.pathname;
    if (location.pathname !== "/") return;
    const targetId = location.hash.slice(1);
    if (!targetId) return;
    const returningFromProjectDetail =
      previousPathname.startsWith("/projects/") ||
      instantScrollLocationKeyRef.current === location.key;
    if (previousPathname.startsWith("/projects/")) {
      instantScrollLocationKeyRef.current = location.key;
    }
    if (returningFromProjectDetail) {
      const behavior = getScrollBehavior();
      if (targetId === "home") {
        window.scrollTo({ top: 0, behavior });
      } else {
        document
          .getElementById(targetId)
          ?.scrollIntoView({ block: "start", behavior });
      }
      return;
    }
    let secondFrame: number | undefined;
    const firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(() => {
        if (targetId === "home") {
          window.scrollTo({ top: 0, behavior: getScrollBehavior() });
          return;
        }
        document
          .getElementById(targetId)
          ?.scrollIntoView({ block: "start", behavior: getScrollBehavior() });
      });
    });
    return () => {
      cancelAnimationFrame(firstFrame);
      if (secondFrame) cancelAnimationFrame(secondFrame);
    };
  }, [location.key, location.pathname, location.hash]);

  return (
    <div className="public-portfolio min-w-0">
      <a
        className="fixed top-2 left-2 z-20 -translate-y-[160%] border border-border bg-surface px-4 py-[0.65rem] focus:translate-y-0 text-accent underline-offset-[0.2em] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
        href="#main-content"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main
        className="main-content mx-auto w-[min(100%_-_2rem,72rem)] min-h-[calc(100vh_-_9rem)] pt-[4.25rem] min-[1024px]:pt-[5.75rem] max-[639px]:min-h-[calc(100vh_-_8rem)] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
        id="main-content"
        tabIndex={-1}
      >
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route
            path="/projects"
            element={<Navigate to="/#projects" replace />}
          />
          <Route
            path="/projects/:slug"
            element={
              <Suspense fallback={<LoadingPage title="Loading project" />}>
                <ProjectDetailPage />
              </Suspense>
            }
          />
          <Route path="/about" element={<Navigate to="/#about" replace />} />
          <Route
            path="/contact"
            element={<Navigate to="/#contact" replace />}
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <footer className="pb-[max(1.5rem,env(safe-area-inset-bottom))] text-sm text-muted min-[1024px]:pb-6">
        <div className="mx-auto flex min-h-[4.5rem] w-[min(100%_-_2rem,72rem)] items-center justify-center border-t border-border text-center max-[639px]:flex-col max-[639px]:py-4">
          <span>
            © {new Date().getFullYear()} {SITE_OWNER_NAME}. All rights reserved.
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
