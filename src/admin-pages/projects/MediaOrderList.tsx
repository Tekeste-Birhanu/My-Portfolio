import type { ChangeEvent, PointerEvent } from "react";
import { AdminIcon } from "../../shared/components/Icon.tsx";
import type {
  ProjectMedia,
  ProjectMediaWithUrl,
} from "../../lib/project-media-admin.ts";

type OrderedMediaItem = {
  token: string;
  item: ProjectMediaWithUrl | null;
  previewUrl?: string;
  removed?: boolean;
  isMain?: boolean;
};

function fileSize(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

type MediaOrderListProps = {
  items: OrderedMediaItem[];
  dragging: string | null;
  dragOver: string | null;
  busy: boolean;
  onPointerDown: (event: PointerEvent<HTMLLIElement>, token: string) => void;
  onPointerMove: (event: PointerEvent<HTMLLIElement>, token: string) => void;
  onPointerUp: (event: PointerEvent<HTMLLIElement>, token: string) => void;
  onCancelDrag: () => void;
  onKeyDown: (event: React.KeyboardEvent<HTMLLIElement>, token: string) => void;
  onAddFiles: (event: ChangeEvent<HTMLInputElement>) => void;
  onReplace: (item: ProjectMedia, event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: (item: ProjectMedia) => void;
  onRestore: (item: ProjectMediaWithUrl) => void;
  onClearReplacement: (item: ProjectMedia) => void;
  onRemoveDraft: (token: string) => void;
};

export function MediaOrderList({
  items,
  dragging,
  dragOver,
  busy,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onCancelDrag,
  onKeyDown,
  onAddFiles,
  onReplace,
  onRemove,
  onRestore,
  onClearReplacement,
  onRemoveDraft,
}: MediaOrderListProps) {
  return (
    <ol
      className="admin-media-list grid list-none grid-cols-3 items-start gap-4 m-0 p-0 max-[640px]:grid-cols-1"
      aria-label="Project media order"
    >
      {items.map(({ token, item, previewUrl, removed, isMain }, index) => (
        <li
          className={`admin-media-item grid content-start gap-3 rounded-[4px] border p-3 touch-none ${removed ? "border-border opacity-60" : dragging === token ? "border-accent opacity-60 cursor-grabbing" : dragOver === token ? "border-accent ring-2 ring-accent/40 cursor-grab" : "border-border cursor-grab active:cursor-grabbing"}`}
          key={token}
          data-media-order-token={token}
          tabIndex={removed ? -1 : 0}
          aria-label={removed
            ? `Image ${index + 1} marked for removal; restore it or save the project`
            : `Image ${index + 1} of ${items.length}; drag to reorder or use the up and down arrow keys`}
          onPointerDown={(event) => {
            if (!removed) onPointerDown(event, token);
          }}
          onPointerMove={(event) => onPointerMove(event, token)}
          onPointerUp={(event) => onPointerUp(event, token)}
          onPointerCancel={onCancelDrag}
          onKeyDown={(event) => onKeyDown(event, token)}
        >
          {previewUrl ? (
            <figure className="grid gap-2 w-full m-0">
              <img
                className="block w-full aspect-[4/3] border border-border rounded-[4px] bg-surface object-contain"
                src={previewUrl}
                alt=""
                draggable={false}
              />
              <figcaption className="text-muted text-[0.85rem]">
                {item ? "Replacement draft" : `New image${isMain ? " · Main image" : ""}`}
              </figcaption>
            </figure>
          ) : item ? (
            <img
              className="admin-media-preview block w-full aspect-[4/3] border border-border rounded-[4px] bg-surface object-contain"
              src={item.url}
              alt=""
              draggable={false}
            />
          ) : null}
          <div className="admin-media-details grid content-start gap-3 min-w-0">
            {item && (
              <p className="m-0 text-muted text-[0.85rem]">
                {removed
                  ? "Marked for removal · draft"
                  : `${item.media_type === "gif" ? "GIF · " : ""}${fileSize(Number(item.size_bytes))}${isMain ? " · Main image" : ""}`}
              </p>
            )}
            <div className="admin-media-actions flex flex-wrap items-center gap-2">
              {item && removed ? (
                <button
                  className="inline-flex min-h-11 items-center gap-2 rounded-[4px] border border-border bg-transparent px-3 text-muted hover:border-control-border hover:text-text focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
                  type="button"
                  disabled={busy}
                  onClick={() => onRestore(item)}
                >
                  <AdminIcon name="back" />
                  Undo remove
                </button>
              ) : item ? (
                <>
                  <label
                    className="relative inline-grid h-11 w-11 place-items-center rounded-[4px] border border-border text-muted cursor-pointer hover:border-control-border hover:bg-surface-subtle hover:text-text focus-within:outline-2 focus-within:outline-accent focus-within:outline-offset-[3px]"
                    title="Stage image replacement"
                  >
                    <AdminIcon name="replace" />
                    <input
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      disabled={busy}
                      onChange={(event) => onReplace(item, event)}
                      aria-label={`Choose replacement for image ${index + 1}`}
                    />
                  </label>
                  {previewUrl && (
                    <button
                      className="grid h-11 w-11 place-items-center rounded-[4px] border border-border bg-transparent text-muted hover:border-control-border hover:text-text focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
                      type="button"
                      aria-label="Discard replacement draft"
                      title="Discard replacement draft"
                      disabled={busy}
                      onClick={() => onClearReplacement(item)}
                    >
                      <AdminIcon name="close" />
                    </button>
                  )}
                  <button
                    className="grid h-11 w-11 place-items-center rounded-[4px] border border-border bg-transparent text-error cursor-pointer hover:border-error hover:bg-[color-mix(in_srgb,var(--color-error)_14%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
                    type="button"
                    aria-label="Mark image for removal"
                    title="Mark image for removal"
                    disabled={busy}
                    onClick={() => onRemove(item)}
                  >
                    <AdminIcon name="trash" />
                  </button>
                </>
              ) : (
                <button
                  className="grid h-11 w-11 place-items-center rounded-[4px] border border-border bg-transparent text-muted cursor-pointer hover:border-control-border hover:text-text focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] disabled:cursor-not-allowed"
                  type="button"
                  aria-label="Remove new image draft"
                  title="Remove new image draft"
                  disabled={busy}
                  onClick={() => onRemoveDraft(token)}
                >
                  <AdminIcon name="trash" />
                </button>
              )}
            </div>
          </div>
        </li>
      ))}
      <li className="admin-media-item grid content-start gap-3 rounded-[4px] border border-dashed border-control-border p-3">
        <label className="grid h-full min-h-40 cursor-pointer content-center justify-items-center gap-3 rounded-[4px] text-muted hover:bg-surface-subtle hover:text-text focus-within:outline-2 focus-within:outline-accent focus-within:outline-offset-[3px]">
          <span className="grid w-full aspect-[4/3] place-items-center rounded-[4px] bg-surface">
            <AdminIcon name="plus" className="size-8" />
          </span>
          <span className="font-mono text-sm">Add images</span>
          <input
            className="sr-only"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            multiple
            disabled={busy}
            onChange={onAddFiles}
            aria-label="Add project images"
          />
        </label>
      </li>
    </ol>
  );
}
