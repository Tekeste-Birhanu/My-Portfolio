export function SectionLoadError({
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
