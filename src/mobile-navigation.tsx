import { useEffect, useRef, useState } from "react";
import type { MouseEvent, ReactNode } from "react";
import { Link } from "react-router-dom";

export type MobileNavigationItem = {
  id: string;
  label: string;
  to: string;
};

export function MobileNavigation({
  brandTo,
  brandLabel,
  items,
  activeId,
  resetKey,
  onItemClick,
  extraAction,
}: {
  brandTo: string;
  brandLabel: string;
  items: readonly MobileNavigationItem[];
  activeId: string | null;
  resetKey?: string;
  onItemClick?: (
    event: MouseEvent<HTMLAnchorElement>,
    item: MobileNavigationItem,
  ) => void;
  extraAction?: (closeMenu: () => void) => ReactNode;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMenuOpen(false);
    };
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    const closeOutside = (event: globalThis.PointerEvent) => {
      if (
        event.target instanceof Node &&
        !headerRef.current?.contains(event.target)
      )
        setMenuOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    document.addEventListener("keydown", closeOnEscape);
    document.addEventListener("pointerdown", closeOutside);
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      document.removeEventListener("keydown", closeOnEscape);
      document.removeEventListener("pointerdown", closeOutside);
    };
  }, [menuOpen]);

  useEffect(() => setMenuOpen(false), [resetKey]);

  return (
    <header
      ref={headerRef}
      className="fixed inset-x-0 top-0 z-20 bg-[color-mix(in_srgb,var(--color-bg)_94%,transparent)] shadow-[0_4px_12px_-6px_rgb(0_0_0_/_0.3)] backdrop-blur-md min-[1024px]:hidden"
    >
      <div className="mx-auto flex h-[4.25rem] w-[min(100%_-_2rem,72rem)] items-center justify-between">
        <Link
          to={brandTo}
          aria-label={brandLabel}
          onClick={() => setMenuOpen(false)}
          className="group grid size-11 place-items-center rounded-standard text-text no-underline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-4"
        >
          <svg
            width="32"
            height="32"
            viewBox="0 0 48 48"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="Tekeste"
            className="transition-opacity group-hover:opacity-80"
          >
            <polygon points="9,9 39,9 39,13 35,17 9,17" fill="currentColor" />
            <polygon points="20,17 28,17 28,35 24,39 20,39" fill="#4caf8a" />
            <rect
              x="31"
              y="33"
              width="6"
              height="6"
              rx="1"
              fill="#4caf8a"
              className="[animation:brand-dot-blink_3s_ease-in-out_infinite] motion-reduce:[animation:none]"
            />
          </svg>
        </Link>
        <button
          ref={menuButtonRef}
          type="button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
          className="grid size-11 place-items-center rounded-standard border-0 bg-transparent text-text hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-4"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            {menuOpen ? (
              <path d="m6 6 12 12M18 6 6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>
      <div
        id="mobile-navigation"
        inert={!menuOpen}
        aria-hidden={!menuOpen}
        className={`absolute inset-x-0 top-full bg-bg shadow-[0_8px_16px_-10px_rgb(0_0_0_/_0.4)] ${menuOpen ? "block" : "hidden"}`}
      >
        <div className="min-h-0 overflow-hidden">
          <nav
            aria-label="Mobile main navigation"
            className="mx-auto box-border max-h-[calc(100dvh_-_4.25rem)] w-[min(100%_-_2rem,72rem)] overflow-y-auto pb-4 pl-8 pr-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {items.map((item) => (
              <Link
                key={item.id}
                to={item.to}
                aria-current={activeId === item.id ? "page" : undefined}
                className={`relative flex min-h-12 items-center py-2 text-base font-medium no-underline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-4 ${activeId === item.id ? "text-accent" : "text-text hover:text-accent"}`}
                onClick={(event) => {
                  setMenuOpen(false);
                  onItemClick?.(event, item);
                }}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 bottom-0 h-px bg-accent ${activeId === item.id ? "block" : "hidden"}`}
                />
              </Link>
            ))}
            {extraAction?.(() => setMenuOpen(false))}
          </nav>
        </div>
      </div>
    </header>
  );
}
