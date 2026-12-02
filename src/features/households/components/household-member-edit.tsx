"use client";

import { useQuery } from "@tanstack/react-query";
import { getBrowserAccessToken } from "@/features/auth/browser-session";
import { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/layout/page-header";
import { fetchOwnHousehold } from "../api";
import { HouseholdMemberForm } from "./household-member-form";

type HouseholdMemberEditProps = {
  societyId: string;
  memberId: string;
};

export function HouseholdMemberEdit({
  societyId,
  memberId,
}: HouseholdMemberEditProps) {
  const query = useQuery({
    queryKey: ["household", societyId, "edit", memberId],
    queryFn: async () => {
      const token = await getBrowserAccessToken();
      if (!token) throw new ApiError("Sign in required", 401, "UNAUTHORIZED");
      return fetchOwnHousehold(token, societyId, false);
    },
  });

  if (query.isLoading) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        Loading member…
      </p>
    );
  }

  if (query.isError) {
    return (
      <p
        role="alert"
        className="inline-alert"
      >
        {query.error instanceof ApiError
          ? query.error.message
          : "Unable to load household member."}
      </p>
    );
  }

  const member = query.data?.items.find((item) => item.id === memberId);
  if (!member) {
    return (
      <div className="page-shell">
        <PageHeader
          title="Edit household member"
          description="Update details or deactivate this household member."
        />
        <p className="empty-hint">Household member not found.</p>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <PageHeader
        title="Edit household member"
        description="Update details or deactivate this household member."
      />
      <HouseholdMemberForm
        key={member.id}
        societyId={societyId}
        member={member}
      />
    </div>
  );
}
