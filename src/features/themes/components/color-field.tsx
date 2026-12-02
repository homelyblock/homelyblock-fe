"use client";

import { useId } from "react";
import { controlClassName, fieldErrorClassName, fieldLabelClassName } from "@/components/ui/control";
import { isValidHex } from "../theme-colors";

type ColorFieldProps = {
  label: string;
  value: string;
  defaultValue: string;
  onChange: (value: string) => void;
  error?: string;
};

export function ColorField({
  label,
  value,
  defaultValue,
  onChange,
  error,
}: ColorFieldProps) {
  const id = useId();
  const pickerValue = isValidHex(value) && value.length !== 4 ? value : defaultValue;

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className={fieldLabelClassName}>
          {label}
        </label>
        {value.toLowerCase() !== defaultValue.toLowerCase() ? (
          <button
            type="button"
            className="text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            onClick={() => onChange(defaultValue)}
          >
            Reset
          </button>
        ) : null}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} color picker`}
          value={pickerValue}
          onChange={(event) => onChange(event.target.value)}
          className="size-11 shrink-0 cursor-pointer rounded-xl border border-border bg-transparent p-1"
        />
        <div
          aria-hidden
          className="size-11 shrink-0 rounded-xl border border-border shadow-sm"
          style={{ backgroundColor: isValidHex(value) ? value : "transparent" }}
        />
        <input
          id={id}
          type="text"
          value={value}
          spellCheck={false}
          autoComplete="off"
          onChange={(event) => onChange(event.target.value)}
          className={`${controlClassName} min-w-0 flex-1 font-mono`}
          aria-invalid={Boolean(error)}
        />
      </div>
      {error ? (
        <p role="alert" className={fieldErrorClassName}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
