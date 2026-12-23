"use client";

import { useId, useRef, useState } from "react";
import { Check, ChevronDown, type LucideIcon } from "lucide-react";

type MenuSelectProps<T extends string> = {
  icon: LucideIcon;
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
};

/**
 * Menu row that expands its choices in place. A native select is avoided because
 * the browser positions and styles its popup, which covers the rest of the menu.
 */
export function MenuSelect<T extends string>({
  icon: Icon,
  label,
  value,
  options,
  onChange,
}: MenuSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selected = options.find((option) => option.value === value)?.label;

  return (
    <div>
      <button
        ref={triggerRef}
        type="button"
        role="menuitem"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((current) => !current)}
        className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-sm hover:bg-muted/70 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      >
        <Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate font-medium text-foreground">{label}</span>
        <span className="inline-flex shrink-0 items-center gap-1 text-sm text-muted-foreground">
          {selected}
          <ChevronDown
            aria-hidden
            className={`size-4 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
          />
        </span>
      </button>
      {open ? (
        <div id={listId} role="group" aria-label={label} className="mb-1 rounded-xl bg-muted/50 p-1">
          {options.map((option) => {
            const checked = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={checked}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-left text-sm text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring md:min-h-9 ${
                  checked ? "bg-card font-semibold shadow-sm" : ""
                }`}
              >
                {option.label}
                {checked ? <Check aria-hidden className="size-4 shrink-0 text-primary" /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
