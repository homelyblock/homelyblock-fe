import type { ReactNode } from "react";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "cn";

type FormBusyProps = {
  active: boolean;
  label?: string;
  className?: string;
  children: ReactNode;
};

/** Keeps form values visible while save/navigation runs; blocks double submits. */
export function FormBusy({
  active,
  label = "Saving…",
  className,
  children,
}: FormBusyProps) {
  return (
    <div className={cn("relative", className)}>
      {children}
      {active ? (
        <div
          aria-busy="true"
          aria-live="polite"
          className="absolute inset-0 z-10 flex items-center justify-center rounded-[inherit] bg-background/70 backdrop-blur-[1px]"
        >
          <Spinner label={label} className="rounded-lg bg-background px-3 py-2 shadow-sm" />
        </div>
      ) : null}
    </div>
  );
}
