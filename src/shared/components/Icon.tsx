type AdminIconName = "plus" | "trash" | "close" | "replace" | "back";

export function AdminIcon({
  name,
  className = "size-4",
}: {
  name: AdminIconName;
  className?: string;
}) {
  const shape = {
    plus: <path d="M12 5v14M5 12h14" />,
    trash: (
      <>
        <path d="M4 7h16M10 11v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    replace: (
      <>
        <path d="M3 8h16m-4-4 4 4-4 4" />
        <path d="M21 16H5m4-4-4 4 4 4" />
      </>
    ),
    back: <path d="M19 12H5m7 7-7-7 7-7" />,
  }[name];

  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {shape}
    </svg>
  );
}
