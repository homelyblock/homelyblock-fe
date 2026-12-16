const controlBase =
  "rounded-xl border border-input bg-[var(--theme-input-background)] px-3 text-base text-foreground shadow-sm outline-none placeholder:text-muted-foreground hover:border-ring/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 disabled:cursor-not-allowed disabled:opacity-60 md:text-sm";

/** Full-width text fields and selects. */
export const controlClassName = `h-11 w-full ${controlBase}`;

/** Filters and inline controls that sit beside other actions. */
export const filterControlClassName = `h-11 ${controlBase}`;

/** Compact toolbar search / filter controls (single dense action row). */
export const toolbarControlClassName = `h-9 min-h-9 max-h-9 rounded-lg border border-input bg-[var(--theme-input-background)] px-2.5 text-base text-foreground shadow-sm outline-none placeholder:text-muted-foreground hover:border-ring/40 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60 md:text-sm`;

/** Dense form inputs for multi-section create/edit screens. */
export const compactControlClassName = `h-9 w-full rounded-lg border border-input bg-[var(--theme-input-background)] px-2.5 text-base text-foreground shadow-sm outline-none placeholder:text-muted-foreground hover:border-ring/40 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 disabled:cursor-not-allowed disabled:opacity-60 md:text-sm`;

/** Multi-line fields. Height comes from rows, not a single-line control. */
export const textareaClassName = `min-h-28 w-full py-2.5 ${controlBase}`;

/** Short textarea for compact multi-section forms. */
export const compactTextareaClassName = `min-h-[4.5rem] w-full rounded-lg border border-input bg-[var(--theme-input-background)] px-2.5 py-2 text-base text-foreground shadow-sm outline-none placeholder:text-muted-foreground hover:border-ring/40 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60 md:text-sm`;

export const checkboxClassName =
  "size-5 shrink-0 rounded border border-input bg-card accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60 md:size-4";

/** Label row that enlarges the effective checkbox tap area on phones. */
export const checkboxFieldClassName =
  "flex min-h-11 items-center gap-2.5 text-sm text-foreground";

/**
 * Primary page/list CTA (often a Link). Full 44px height on phones;
 * slightly denser on md+ to match existing desktop chrome.
 */
export const primaryActionClassName =
  "inline-flex h-11 min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-[var(--theme-primary-hover)] md:h-9 md:min-h-9 md:px-3";

/** Outline/secondary page action link. */
export const secondaryActionClassName =
  "inline-flex h-11 min-h-11 items-center justify-center rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground hover:bg-muted/60 md:h-9 md:min-h-9";

/** Compact chip-style quick actions; still meet the phone touch floor. */
export const quickActionClassName =
  "inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-[var(--theme-surface)] px-3 py-2.5 text-sm font-medium text-foreground shadow-sm hover:border-primary/30 hover:bg-accent md:min-h-0 md:rounded-lg md:py-2 md:shadow-none";

/** Two-column quick-action grid on phones; wraps on desktop. */
export const quickActionGridClassName =
  "grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-4";

/** Secondary outline control aligned with surface tokens. */
export const chromeButtonClassName =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-border bg-[var(--theme-surface)] text-foreground shadow-sm hover:bg-muted/60";

/** Search submit / clear icon button next to filter controls. */
export const searchIconButtonClassName =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-input bg-[var(--theme-input-background)] text-foreground shadow-sm hover:border-ring/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60";

export const fieldLabelClassName = "type-label block text-foreground";

export const fieldHintClassName = "type-caption text-muted-foreground";

export const fieldErrorClassName =
  "text-sm text-[color:var(--theme-danger)]";
