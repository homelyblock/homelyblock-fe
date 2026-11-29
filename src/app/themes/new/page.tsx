import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { buttonVariants } from "@/components/ui/button";
import { ApiError } from "@/services/api-client";
import { getSupabasePublicConfig } from "@/config/supabase-public-env";
import {
  getServerAccessToken,
  redirectToSignIn,
} from "@/features/auth/server-session";
import { redirectForLoadFailure, rethrowIfNavigation } from "@/features/shell/navigation";
import { fetchMe } from "@/features/societies/api";
import { ThemeEditorForm } from "@/features/themes/components/theme-editor-form";
import { EVERGREEN_IVORY_COLORS } from "@/features/themes/theme-colors";

export const instant = false;

export default async function NewThemePage() {
  if (!getSupabasePublicConfig()) {
    redirect("/admin/sign-in");
  }

  const token = await getServerAccessToken();
  if (!token) {
    await redirectToSignIn();
    throw new Error("Redirect failed");
  }

  try {
    const me = await fetchMe(token);
    if (me.platformRole !== "PLATFORM_OWNER") {
      redirect("/forbidden");
    }
  } catch (error) {
    rethrowIfNavigation(error);
    if (error instanceof ApiError && error.status === 403) {
      redirect("/forbidden");
    }
    redirectForLoadFailure(error);
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        title="Create theme"
        description="Configure colors, preview with real components, then save. Apply from the themes list when ready."
        actions={
          <Link href="/themes" className={buttonVariants({ variant: "outline" })}>
            Back to themes
          </Link>
        }
      />
      <ThemeEditorForm mode="create" initialColors={EVERGREEN_IVORY_COLORS} />
    </div>
  );
}
