"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { controlClassName } from "@/components/ui/control";
import { Spinner } from "@/components/ui/spinner";
import { useI18n } from "@/i18n/provider";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { ApiError } from "@/services/api-client";
import { searchUsers } from "../api";
import type { UserSearchItem } from "../types";

type UserSearchSelectorProps = {
  selected: UserSearchItem | null;
  onSelect: (user: UserSearchItem | null) => void;
  error?: string[];
  label?: string;
  inputId?: string;
  /**
   * When set, society admins search that society. An account with no
   * membership is returned only when the query is its full email address.
   * Omit for platform-owner society creation.
   */
  societyId?: string;
  /** Parent pages pass true only for a platform owner or an active society admin. */
  canSearch: boolean;
};

export function UserSearchSelector({
  selected,
  onSelect,
  error,
  label = "Initial society admin",
  inputId = "admin-search",
  societyId,
  canSearch,
}: UserSearchSelectorProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");

  const canSubmit = query.trim().length >= 2;
  const search = useQuery({
    queryKey: ["user-search", societyId ?? "platform", submitted],
    enabled: canSearch && submitted.length >= 2 && !selected,
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) {
        throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      }
      return searchUsers(token, submitted, 10, societyId);
    },
  });

  function runSearch() {
    const next = query.trim();
    if (next.length < 2 || search.isFetching || selected) return;
    if (next === submitted) {
      void search.refetch();
      return;
    }
    setSubmitted(next);
  }

  if (!canSearch) {
    return null;
  }

  return (
    <div className="space-y-2">
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-foreground"
      >
        {label}
      </label>

      {selected ? (
        <div className="list-row flex items-start justify-between gap-3 border-none px-3.5 py-2.5 sm:px-4">
          <div>
            <p className="text-sm font-medium text-foreground">
              {selected.displayName}
            </p>
            <p className="text-xs text-muted-foreground">
              {selected.email ?? "No email on profile"}
            </p>
          </div>
          <button
            type="button"
            className="inline-flex min-h-11 items-center text-sm font-medium text-foreground underline-offset-4 hover:underline md:min-h-0"
            onClick={() => {
              onSelect(null);
              setQuery("");
              setSubmitted("");
            }}
          >
            {t("search.change")}
          </button>
        </div>
      ) : (
        <>
          <div className="flex gap-2">
            <input
              id={inputId}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  runSearch();
                }
              }}
              placeholder={
                societyId
                  ? "Name in this society, or a full email address"
                  : "Search by name or email"
              }
              aria-invalid={Boolean(error?.length)}
              className={`${controlClassName} min-w-0 flex-1`}
            />
            <button
              type="button"
              onClick={runSearch}
              disabled={!canSubmit || search.isFetching}
              aria-label={t("search.action")}
              title={t("search.action")}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-input bg-[var(--theme-input-background)] text-foreground shadow-sm hover:border-ring/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Search aria-hidden className="size-4" strokeWidth={2} />
            </button>
          </div>
          {query.trim().length > 0 && query.trim().length < 2 ? (
            <p className="text-xs text-muted-foreground">{t("search.minChars")}</p>
          ) : null}
          {query.trim().length >= 2 && !submitted ? (
            <p className="text-xs text-muted-foreground">{t("search.hint")}</p>
          ) : null}
          {search.isFetching ? (
            <Spinner label={t("search.searching")} />
          ) : null}
          {search.isError ? (
            <p role="alert" className="text-sm text-destructive">
              {search.error instanceof ApiError
                ? search.error.message
                : t("search.failed")}
            </p>
          ) : null}
          {search.isSuccess && search.data.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {societyId
                ? submitted.includes("@")
                  ? "No account with that email is available to invite. Search does not create an account or a membership."
                  : "No matching member in this society."
                : "No matching users found."}
            </p>
          ) : null}
          {search.isSuccess && search.data.length > 0 ? (
            <ul className="module-list">
              {search.data.map((user) => (
                <li key={user.id}>
                  <button
                    type="button"
                    className="list-row flex min-h-11 w-full flex-col items-start px-3.5 py-2.5 text-left transition-colors hover:bg-muted/50 sm:px-4"
                    onClick={() => onSelect(user)}
                  >
                    <span className="text-sm font-medium text-foreground">
                      {user.displayName}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {user.email ?? "No email on profile"}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </>
      )}

      {error?.length ? (
        <p className="text-sm text-destructive">{error[0]}</p>
      ) : null}
    </div>
  );
}
