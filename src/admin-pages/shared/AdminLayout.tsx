import { useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useAdminAuth } from "../auth/AuthContext.tsx";
import { MobileNavigation } from "../../shared/components/MobileNavigation.tsx";

const adminSections = [
  { label: "Projects", to: "/admin/projects", id: "projects" },
  { label: "About", to: "/admin/about", id: "about" },
  { label: "Contact", to: "/admin/contact", id: "contact" },
] as const;

export function AdminLayout() {
  const { signOut } = useAdminAuth();
  const [signingOut, setSigningOut] = useState(false);
  const location = useLocation();
  const routeParts = location.pathname.split("/").filter(Boolean).slice(1);
  const activeSection =
    routeParts[0] === "about"
      ? "about"
      : routeParts[0] === "contact"
        ? "contact"
        : "projects";
  const title =
    routeParts[0] === "about"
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
        <div className="mb-5 flex items-end justify-between border-b border-border pb-3 max-[1023px]:items-center max-[1023px]:border-b-0 max-[1023px]:pb-0">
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
