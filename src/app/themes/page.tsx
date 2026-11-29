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
import { ThemeList } from "@/features/themes/components/theme-list";

export const instant = false;

export default async function ThemesPage() {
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
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <PageHeader
        title="Themes"
        description="Themes change HomelyBlock’s global appearance for every user. Preview and save themes, then apply one to the whole platform."
        actions={
          <Link href="/themes/new" className={buttonVariants()}>
            Create theme
          </Link>
        }
      />
      <ThemeList />
    </div>
  );
}
