"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/**
 * Syncs a list status filter with the `status` search parameter.
 * Invalid / unsupported values are treated as "all" (empty string).
 */
export function useListStatusParam<T extends string>(
  allowed: readonly T[],
): {
  status: T | "";
  setStatus: (next: T | "") => void;
} {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const status = useMemo(() => {
    const raw = searchParams.get("status") ?? "";
    return (allowed as readonly string[]).includes(raw) ? (raw as T) : "";
  }, [allowed, searchParams]);

  const setStatus = useCallback(
    (next: T | "") => {
      const params = new URLSearchParams(searchParams.toString());
      if (next) {
        params.set("status", next);
      } else {
        params.delete("status");
      }
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  return { status, setStatus };
}
