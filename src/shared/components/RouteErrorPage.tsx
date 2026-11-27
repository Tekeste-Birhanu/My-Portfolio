import { useEffect, useState } from "react";
import { useLocation, useRouteError } from "react-router-dom";

export function RouteErrorPage() {
  useRouteError();
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith("/admin");
  const [isOffline, setIsOffline] = useState(() => !navigator.onLine);

  useEffect(() => {
    const updateConnection = () => setIsOffline(!navigator.onLine);
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    return () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
    };
  }, []);

  const home = isAdmin ? "/admin" : "/";

  return (
    <main className="mx-auto grid min-h-[100svh] w-[min(100%_-_2rem,72rem)] place-items-center py-12 text-text">
      <section
        className="error-page-enter w-full max-w-2xl border-l-2 border-error pl-6 sm:pl-10"
        aria-labelledby="route-error-title"
      >
        <p className="m-0 mb-3 font-mono text-sm tracking-[0.08em] text-error uppercase">
          {isOffline ? "Connection lost" : "Temporary interruption"}
        </p>
        <h1
          className="m-0 max-w-[18ch] font-mono text-[clamp(2rem,7vw,3.5rem)] font-medium leading-tight"
          id="route-error-title"
        >
          {isOffline ? "You’re offline." : "This page hit a snag."}
        </h1>
        <p className="mb-6 mt-5 max-w-[56ch] text-lg text-muted" role="alert">
          {isOffline
            ? "Some parts of the site need an internet connection. Check your connection, then try again."
            : "The page couldn’t finish loading. It may be a temporary connection issue; please try again."}
        </p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <button
            className="min-h-11 rounded-[4px] border border-accent bg-transparent px-4 py-[0.55rem] font-mono text-accent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            type="button"
            onClick={() => window.location.reload()}
          >
            Try again
          </button>
          <a
            className="inline-flex min-h-11 items-center font-mono font-semibold text-accent underline-offset-[0.2em] hover:underline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            href={home}
          >
            {isAdmin ? "Go to admin sign in" : "Go to home"}
            <span aria-hidden="true" className="ml-2">→</span>
          </a>
        </div>
      </section>
    </main>
  );
}
