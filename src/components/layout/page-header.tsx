import type { ReactNode } from "react";
import { cn } from "cn";

type PageHeaderProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
  /** Hide the title (e.g. when BackLink already shows it). */
  hideTitle?: boolean;
};

/**
 * Page title block. Descriptions stay desktop-only to save mobile vertical space.
 */
export function PageHeader({
  title,
  description,
  actions,
  className,
  hideTitle = false,
}: PageHeaderProps) {
  if (hideTitle && !description && !actions) return null;

  return (
    <div
      className={cn(
        "flex flex-col gap-2 md:gap-3 md:flex-row md:flex-wrap md:items-end md:justify-between",
        className,
      )}
    >
      {!hideTitle || description ? (
        <div className="min-w-0">
          {!hideTitle ? <h1 className="page-title">{title}</h1> : null}
          {description ? (
            <p
              className={cn(
                "type-body max-w-2xl text-muted-foreground",
                "hidden md:block",
                !hideTitle && "md:mt-1.5",
              )}
            >
              {description}
            </p>
          ) : null}
        </div>
      ) : null}
      {actions ? (
        <div className="flex w-full flex-wrap gap-2 md:w-auto md:justify-end">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
