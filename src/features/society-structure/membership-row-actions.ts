import type { ActionMenuItem } from "@/components/ui/action-menu";
import type { Membership } from "./types";

type BuildMembershipRowActionsParams = {
  member: Membership;
  soleAdminId?: string;
  pending: boolean;
  t: (key: string) => string;
  changeStatus: (memberId: string, status: "ACTIVE") => void;
  reissue: (memberId: string) => void;
  revoke: (memberId: string) => void;
  requestSuspend: (member: Membership) => void;
};

export function buildMembershipRowActions({
  member,
  soleAdminId,
  pending,
  t,
  changeStatus,
  reissue,
  revoke,
  requestSuspend,
}: BuildMembershipRowActionsParams): ActionMenuItem[] {
  const actions: ActionMenuItem[] = [];
  if (member.invitationState === "PENDING") {
    actions.push({
      key: "activate",
      label: t("members.activate"),
      primary: true,
      disabled: pending,
      onClick: () => changeStatus(member.id, "ACTIVE"),
    });
    actions.push({
      key: "revoke",
      label: t("directory.revoke"),
      variant: "outline",
      disabled: pending,
      onClick: () => revoke(member.id),
    });
  }
  if (member.invitationState === "EXPIRED" || member.status === "REMOVED") {
    actions.push({
      key: "reissue",
      label: t("directory.reissue"),
      primary: true,
      disabled: pending,
      onClick: () => reissue(member.id),
    });
  }
  if (member.status === "SUSPENDED" || member.status === "REMOVED") {
    actions.push({
      key: "restore",
      label: t("members.restore"),
      primary: true,
      disabled: pending,
      onClick: () => changeStatus(member.id, "ACTIVE"),
    });
  }
  if (member.status === "ACTIVE" && member.id !== soleAdminId) {
    actions.push({
      key: "suspend",
      label: t("members.suspend"),
      variant: "outline",
      disabled: pending,
      onClick: () => requestSuspend(member),
    });
  }
  return actions;
}