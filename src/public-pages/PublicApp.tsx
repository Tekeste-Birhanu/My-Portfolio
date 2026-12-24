import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { NotFoundPage, LoadingPage } from "../shared/components/PublicPageStates.tsx";
import { MobileNavigation } from "../shared/components/MobileNavigation.tsx";
import { HomePage } from "./home/HomePage.tsx";
import type { PortfolioIntroStage } from "./PortfolioIntro.tsx";

const ProjectDetailPage = lazy(
  () => import("./projects/ProjectDetailPage.tsx"),
);
const SITE_OWNER_NAME = "Tekeste Birhanu";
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
        className="site-navigation fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-20 mx-auto hidden min-[1024px]:flex w-[min(100%_-_2rem,72rem)] max-w-[calc(100vw_-_1rem)] -translate-x-1/2 items-center gap-1 rounded-full border border-[color-mix(in_srgb,var(--color-accent)_45%,var(--color-border))] bg-surface px-[0.55rem] py-[0.45rem] shadow-[0_0.25rem_0.9rem_var(--color-shadow)] max-[1023px]:mx-0 max-[1023px]:w-auto min-[1024px]:top-0 min-[1024px]:right-auto min-[1024px]:bottom-auto min-[1024px]:left-1/2 min-[1024px]:h-[4.5rem] min-[1024px]:justify-center min-[1024px]:border-0 min-[1024px]:rounded-none min-[1024px]:bg-[color-mix(in_srgb,var(--color-bg)_92%,transparent)] min-[1024px]:p-0 min-[1024px]:shadow-none min-[1024px]:backdrop-blur-[6px]"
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

function App({
  introStage,
  onHomeContentReady,
}: {
  introStage: PortfolioIntroStage;
  onHomeContentReady: () => void;
}) {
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
    <div
      className={`public-portfolio min-w-0${introStage === "active" ? " public-portfolio--intro" : ""}`}
    >
      <div
        className={`public-site-content${introStage === "active" ? " public-site-content--intro" : ""}`}
        aria-hidden={introStage === "active"}
        inert={introStage === "active"}
      >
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
            <Route
              path="/"
              element={<HomePage onContentReady={onHomeContentReady} />}
            />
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
    </div>
  );
}

export default App;
