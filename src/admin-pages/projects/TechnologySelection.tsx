import { AdminIcon } from "../../shared/components/Icon.tsx";
import type { ReactNode } from "react";
import type { Technology } from "./project-types.ts";

type OrderedTechnology = {
  token: string;
  name: string;
  technology: Technology | null;
};

export function TechnologySelection({
  technologies,
  selectedItems,
  availableTechnologies,
  newTechnologyName,
  deletingTechnologyId,
  renderTechnology,
  onToggle,
  onDelete,
  onNewTechnologyNameChange,
  onAdd,
}: {
  technologies: Technology[];
  selectedItems: OrderedTechnology[];
  availableTechnologies: Technology[];
  newTechnologyName: string;
  deletingTechnologyId: string | null;
  renderTechnology: (item: OrderedTechnology) => ReactNode;
  onToggle: (id: string) => void;
  onDelete: (technology: Technology) => void;
  onNewTechnologyNameChange: (value: string) => void;
  onAdd: () => void;
}) {
  return (
    <fieldset className="m-0 grid gap-[0.8rem] rounded-[4px] border border-border p-4">
      <legend className="px-[0.35rem] font-mono font-semibold">
        Technologies
      </legend>
      {technologies.length === 0 && selectedItems.length === 0 ? (
        <p className="text-muted text-[0.9rem] m-0 mb-3">
          No technologies have been used yet. Add one below.
        </p>
      ) : (
        <div
          className="flex flex-wrap gap-2"
          role="list"
          aria-label="Selected technologies"
        >
          {selectedItems.map((item) => renderTechnology(item))}
        </div>
      )}
      {availableTechnologies.length > 0 && (
        <div
          className="flex flex-wrap gap-2"
          role="list"
          aria-label="Available technologies"
        >
          {availableTechnologies.map((technology) => (
            <div
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-border bg-surface pl-[0.65rem] pr-[0.35rem]"
              key={technology.id}
              role="listitem"
            >
              <label className="inline-flex min-h-[42px] items-center gap-2 cursor-pointer">
                <input
                  className="h-4 w-4 accent-accent focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                  type="checkbox"
                  checked={false}
                  onChange={() => onToggle(technology.id)}
                />
                <span>{technology.name}</span>
              </label>
              <button
                className="group inline-grid h-11 w-11 flex-none place-items-center rounded-[4px] border-0 bg-transparent p-0 text-muted text-xl leading-none cursor-pointer hover:text-error focus-visible:text-error disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
                type="button"
                aria-label={`Delete technology ${technology.name}`}
                title={`Delete ${technology.name}`}
                disabled={deletingTechnologyId !== null}
                onClick={() => onDelete(technology)}
              >
                <AdminIcon name="close" className="size-3 opacity-60 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="grid max-w-[30rem] gap-[0.35rem]">
        <label className="font-mono text-[0.9rem]" htmlFor="new-technology">
          Add a reusable technology
        </label>
        <div className="flex items-center gap-2">
          <input
            className="w-full min-h-[44px] rounded-[4px] border border-control-border bg-surface px-[0.7rem] py-[0.6rem] text-text [font:inherit] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            id="new-technology"
            value={newTechnologyName}
            onChange={(event) => onNewTechnologyNameChange(event.target.value)}
          />
          <button
            className="grid h-11 w-11 flex-none place-items-center rounded-[4px] border border-accent bg-transparent text-accent hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,var(--color-surface))] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            type="button"
            aria-label="Add reusable technology"
            title="Add reusable technology"
            onClick={onAdd}
            disabled={!newTechnologyName.trim()}
          >
            <AdminIcon name="plus" />
          </button>
        </div>
      </div>
    </fieldset>
  );
}
