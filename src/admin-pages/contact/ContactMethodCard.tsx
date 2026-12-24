import type { ContactMethod } from "../../lib/contact-admin.ts";
import { CONTACT_METHOD_ICONS } from "../../lib/contact-methods.ts";
import { ContactMethodIcon } from "../../shared/components/ContactMethodIcon.tsx";

export function ContactMethodCard({
  method,
  position,
  total,
  dragged,
  errors,
  onUpdate,
  onRemove,
  onDragStart,
  onDragEnd,
  onDrop,
  onMoveByKey,
}: {
  method: ContactMethod;
  position: number;
  total: number;
  dragged: boolean;
  errors: Map<string, string>;
  onUpdate: (updates: Partial<ContactMethod>) => void;
  onRemove: () => void;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
  onDrop: (fromId: string, toId: string) => void;
  onMoveByKey: (direction: number) => void;
}) {
  return (
    <li
      className={`grid content-start gap-3 min-w-0 p-[0.85rem] border border-border rounded-[4px] bg-bg cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]${dragged ? " opacity-[0.55]" : ""}`}
      data-method-id={method.id}
      draggable="true"
      tabIndex={0}
      aria-label={`Contact method ${method.label || "untitled"}, position ${position} of ${total}. Use the up or down arrow key to reorder.`}
      aria-keyshortcuts="ArrowUp ArrowDown"
      title="Drag card to reorder, or focus and use the arrow keys"
      onDragStart={(event) => {
        if ((event.target as HTMLElement).closest("input, button, [role=combobox]")) {
          event.preventDefault();
          return;
        }
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", method.id);
        onDragStart(method.id);
      }}
      onDragEnd={onDragEnd}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        onDrop(event.dataTransfer.getData("text/plain"), method.id);
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
        event.preventDefault();
        onMoveByKey(event.key === "ArrowUp" ? -1 : 1);
      }}
    >
      <div className="grid gap-3 min-w-0 [&_input]:w-full [&_input]:min-h-[44px] [&_input]:px-[0.7rem] [&_input]:py-[0.55rem] [&_input]:border [&_input]:border-control-border [&_input]:rounded-[4px] [&_input]:bg-surface [&_input]:text-text [&_input]:[font:inherit] [&_select]:w-full [&_select]:min-h-[44px] [&_select]:px-[0.7rem] [&_select]:py-[0.55rem] [&_select]:border [&_select]:border-control-border [&_select]:rounded-[4px] [&_select]:bg-surface [&_select]:text-text [&_select]:[font:inherit]">
        <label className="grid content-start gap-[0.35rem] min-w-0 font-mono text-[0.9rem]">
          <span>Label</span>
          <input
            className="focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            id={`${method.id}-label`}
            value={method.label}
            onChange={(event) => onUpdate({ label: event.target.value })}
            aria-invalid={errors.has(`${method.id}-label`)}
            aria-describedby={errors.has(`${method.id}-label`) ? `${method.id}-label-error` : undefined}
          />
          {errors.has(`${method.id}-label`) && (
            <span id={`${method.id}-label-error`} className="text-error text-[0.9rem]">
              {errors.get(`${method.id}-label`)}
            </span>
          )}
        </label>
        <label className="grid content-start gap-[0.35rem] min-w-0 font-mono text-[0.9rem]">
          <span id={`${method.id}-icon-label`}>Icon</span>
          {method.method_type === "email" ? (
            <span className="inline-flex min-h-[44px] items-center text-text" role="img" aria-label="Email logo">
              <ContactMethodIcon icon="email" className="size-6" />
            </span>
          ) : (
            <div
              id={`${method.id}-icon`}
              className={`grid grid-cols-6 gap-1 rounded-[4px] border bg-surface p-1${errors.has(`${method.id}-icon`) ? " border-error" : " border-control-border"}`}
              role="radiogroup"
              aria-labelledby={`${method.id}-icon-label`}
              aria-invalid={errors.has(`${method.id}-icon`) || undefined}
              aria-describedby={errors.has(`${method.id}-icon`) ? `${method.id}-icon-error` : undefined}
            >
              {CONTACT_METHOD_ICONS.map((icon, index) => (
                <button
                  key={icon.value}
                  className={`grid min-h-10 min-w-0 place-items-center rounded-[3px] border-2 text-text hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px]${method.icon_key === icon.value ? " border-accent bg-[color-mix(in_srgb,var(--color-accent)_16%,var(--color-surface))] text-accent" : " border-transparent bg-transparent"}`}
                  type="button"
                  role="radio"
                  aria-label={icon.label}
                  aria-checked={method.icon_key === icon.value}
                  title={icon.label}
                  tabIndex={method.icon_key === icon.value ? 0 : -1}
                  onClick={() => onUpdate({ icon_key: icon.value })}
                  onKeyDown={(event) => {
                    if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"].includes(event.key)) return;
                    event.preventDefault();
                    const next = event.key === "Home"
                      ? 0
                      : event.key === "End"
                        ? CONTACT_METHOD_ICONS.length - 1
                        : (index + (["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : -1) + CONTACT_METHOD_ICONS.length) % CONTACT_METHOD_ICONS.length;
                    onUpdate({ icon_key: CONTACT_METHOD_ICONS[next].value });
                    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("[role=radio]")[next]?.focus();
                  }}
                >
                  <ContactMethodIcon icon={icon.value} className="size-5" />
                </button>
              ))}
            </div>
          )}
          {errors.has(`${method.id}-icon`) && (
            <span id={`${method.id}-icon-error`} className="text-error text-[0.9rem]">
              {errors.get(`${method.id}-icon`)}
            </span>
          )}
        </label>
        <label className="grid content-start gap-[0.35rem] min-w-0 font-mono text-[0.9rem]">
          <span>
            {method.method_type === "email" ? "Email address" : method.icon_key === "phone" ? "Phone number" : "URL"}
          </span>
          <input
            className="focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            id={`${method.id}-value`}
            type={method.method_type === "email" ? "email" : method.icon_key === "phone" ? "tel" : "url"}
            value={method.value}
            placeholder={method.method_type === "email" ? "you@example.com" : method.icon_key === "phone" ? "+1 555 123 4567" : "https://…"}
            onChange={(event) => onUpdate({ value: event.target.value })}
            aria-invalid={errors.has(`${method.id}-value`)}
            aria-describedby={errors.has(`${method.id}-value`) ? `${method.id}-value-error` : undefined}
          />
          {errors.has(`${method.id}-value`) && (
            <span id={`${method.id}-value-error`} className="text-error text-[0.9rem]">
              {errors.get(`${method.id}-value`)}
            </span>
          )}
        </label>
      </div>
      <div className="flex justify-center">
        {method.method_type === "link" && (
          <button
            className="min-h-10 justify-self-center rounded-[4px] border border-[color-mix(in_srgb,var(--color-error)_40%,var(--color-border))] bg-transparent px-3 font-mono text-sm text-muted hover:border-error hover:text-error hover:bg-[color-mix(in_srgb,var(--color-error)_8%,var(--color-surface))] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px]"
            type="button"
            aria-label={`Remove ${method.label || "contact method"}`}
            title="Remove contact method"
            onClick={onRemove}
          >
            Remove
          </button>
        )}
      </div>
    </li>
  );
}
