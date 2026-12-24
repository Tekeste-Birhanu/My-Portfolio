import type { KeyboardEvent, MouseEvent, PointerEvent } from "react";
import { AdminIcon } from "../../shared/components/Icon.tsx";
import type { Technology } from "./project-types.ts";

export interface TechnologyChipProps {
  token: string;
  name: string;
  technology: Technology | null;
  dragging: boolean;
  dragOver: boolean;
  deletingTechnology: boolean;
  onPointerDown: (event: PointerEvent<HTMLDivElement>, token: string) => void;
  onPointerMove: (event: PointerEvent<HTMLDivElement>, token: string) => void;
  onPointerUp: (event: PointerEvent<HTMLDivElement>, token: string) => void;
  onPointerCancel: () => void;
  onClick: (event: MouseEvent<HTMLDivElement>) => void;
  onKeyDown: (event: KeyboardEvent<HTMLDivElement>, token: string) => void;
  onToggle: (technologyId: string) => void;
  onDelete: (technology: Technology) => void;
  onRemoveDraft: (token: string, name: string) => void;
}

export function TechnologyChip({
  token,
  name,
  technology,
  dragging,
  dragOver,
  deletingTechnology,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onClick,
  onKeyDown,
  onToggle,
  onDelete,
  onRemoveDraft,
}: TechnologyChipProps) {
  return (
    <div
      className={`inline-flex min-h-[44px] touch-none items-center gap-2 rounded-[4px] border ${dragging ? "border-accent opacity-60" : dragOver ? "border-accent ring-2 ring-accent/40" : technology ? "border-border" : "border-accent text-accent"} bg-surface pl-[0.65rem] pr-[0.35rem] cursor-grab active:cursor-grabbing`}
      role="listitem"
      data-technology-token={token}
      onPointerDown={(event) => onPointerDown(event, token)}
      onPointerMove={(event) => onPointerMove(event, token)}
      onPointerUp={(event) => onPointerUp(event, token)}
      onPointerCancel={onPointerCancel}
      onClick={onClick}
      onKeyDown={(event) => onKeyDown(event, token)}
      tabIndex={0}
      aria-label={`${name}, reorder with arrow keys`}
    >
      {technology ? (
        <label className="inline-flex min-h-[42px] items-center gap-2 cursor-pointer">
          <input
            className="h-4 w-4 accent-accent focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            type="checkbox"
            checked
            onChange={() => onToggle(technology.id)}
          />
          <span>{name}</span>
        </label>
      ) : (
        <span>{name}</span>
      )}
      {technology ? (
        <button
          className="group inline-grid h-11 w-11 flex-none place-items-center rounded-[4px] border-0 bg-transparent p-0 text-muted text-xl leading-none cursor-pointer hover:text-error focus-visible:text-error disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
          type="button"
          aria-label={`Delete technology ${technology.name}`}
          title={`Delete ${technology.name}`}
          disabled={deletingTechnology}
          onClick={() => onDelete(technology)}
        >
          <AdminIcon name="close" className="size-3 opacity-60 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
        </button>
      ) : (
        <button
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border-0 bg-transparent px-[0.35rem] py-[0.2rem] text-inherit underline cursor-pointer focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
          type="button"
          onClick={() => onRemoveDraft(token, name)}
          aria-label={`Remove ${name}`}
        >
          <AdminIcon name="close" />
        </button>
      )}
    </div>
  );
}
