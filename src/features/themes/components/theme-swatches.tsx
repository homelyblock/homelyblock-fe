import type { ThemeColors } from "../theme-colors";

const SWATCH_KEYS = [
  "primary",
  "primaryLight",
  "background",
  "surface",
  "text",
  "border",
] as const;

export function ThemeSwatches({
  colors,
  size = "md",
}: {
  colors: ThemeColors;
  size?: "sm" | "md";
}) {
  const dim = size === "sm" ? "size-4" : "size-5";
  return (
    <div className="flex items-center gap-1" aria-hidden>
      {SWATCH_KEYS.map((key) => (
        <span
          key={key}
          className={`${dim} rounded-full border border-border`}
          style={{ backgroundColor: colors[key] }}
          title={key}
        />
      ))}
    </div>
  );
}
