import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

export type SelectOption = { value: string; label: string };

export function CustomSelect({
  id,
  labelId,
  accessibleLabel,
  value,
  options,
  placeholder,
  className = "",
  invalid,
  describedBy,
  required = false,
  onChange,
}: {
  id: string;
  labelId?: string;
  accessibleLabel: string;
  value: string;
  options: readonly SelectOption[];
  placeholder?: string;
  className?: string;
  invalid?: boolean;
  describedBy?: string;
  required?: boolean;
  onChange: (value: string) => void;
}) {
  const listId = useId();
  const root = useRef<HTMLDivElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(Math.max(0, options.findIndex((option) => option.value === value)));
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () => document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [open]);

  const openList = (index = Math.max(0, options.findIndex((option) => option.value === value))) => {
    setActiveIndex(index);
    setOpen(true);
    requestAnimationFrame(() => optionRefs.current[index]?.focus());
  };
  const closeList = (restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) requestAnimationFrame(() => trigger.current?.focus());
  };
  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openList();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      openList(options.length - 1);
    }
  };
  const onOptionKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = (index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
      setActiveIndex(next);
      optionRefs.current[next]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const next = event.key === "Home" ? 0 : options.length - 1;
      setActiveIndex(next);
      optionRefs.current[next]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeList();
    } else if (event.key === "Tab") {
      closeList(false);
    }
  };

  return (
    <div
      className="relative min-w-0"
      ref={root}
      onBlur={(event) => {
        const nextTarget = event.relatedTarget;
        if (open && !(nextTarget instanceof Node && root.current?.contains(nextTarget))) closeList(false);
      }}
    >
      <button
        ref={trigger}
        className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[4px] border border-control-border bg-surface px-[0.7rem] py-[0.6rem] text-left text-text [font:inherit] focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[3px] ${className}`}
        type="button"
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-labelledby={labelId}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        aria-required={required || undefined}
        onClick={() => open ? closeList(false) : openList()}
        onKeyDown={onTriggerKeyDown}
      >
        <span className="min-w-0 truncate">{selected?.label ?? placeholder ?? "Choose an option"}</span>
        <span aria-hidden="true" className="text-muted">⌄</span>
      </button>
      {open && (
        <div
          className="absolute left-0 right-0 top-[calc(100%+0.25rem)] z-40 max-h-60 overflow-y-auto rounded-[4px] border border-border bg-surface p-1 shadow-lg"
          id={listId}
          role="listbox"
          aria-label={accessibleLabel}
        >
          {options.map((option, index) => (
            <button
              key={option.value}
              ref={(node) => { optionRefs.current[index] = node; }}
              className={`flex min-h-10 w-full items-center rounded-[3px] px-3 py-2 text-left text-text focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-[-2px] ${index === activeIndex ? "bg-surface-subtle" : "bg-transparent"}`}
              type="button"
              role="option"
              aria-selected={option.value === value}
              onFocus={() => setActiveIndex(index)}
              onClick={() => { onChange(option.value); closeList(); }}
              onKeyDown={(event) => onOptionKeyDown(event, index)}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
