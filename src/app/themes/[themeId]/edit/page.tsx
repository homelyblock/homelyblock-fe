import { redirect } from "next/navigation";
import { BackLink } from "@/components/layout/back-link";
import { PageHeader } from "@/components/layout/page-header";
import { ApiError } from "@/services/api-client";
import { getSupabasePublicConfig } from "@/config/supabase-public-env";
import {
  getServerAccessToken,
  redirectToSignIn,
} from "@/features/auth/server-session";
import { redirectForLoadFailure, rethrowIfNavigation } from "@/features/shell/navigation";
import { fetchMe } from "@/features/societies/api";
import { fetchTheme } from "@/features/themes/api";
import { ThemeEditorForm } from "@/features/themes/components/theme-editor-form";

export const instant = false;

export default async function EditThemePage({
  params,
}: {
  params: Promise<{ themeId: string }>;
}) {
  const { themeId } = await params;

  if (!getSupabasePublicConfig()) {
    redirect("/admin/sign-in");
  }

  const token = await getServerAccessToken();
  if (!token) {
    await redirectToSignIn();
    throw new Error("Redirect failed");
  }

  let themeName = "Theme";
  let description: string | null = null;
  let isActive = false;
  let colors = null as Awaited<ReturnType<typeof fetchTheme>>["colors"] | null;

  try {
    const me = await fetchMe(token);
    if (me.platformRole !== "PLATFORM_OWNER") {
      redirect("/forbidden");
    }
    const theme = await fetchTheme(token, themeId);
    themeName = theme.name;
    description = theme.description;
    isActive = theme.isActive;
    colors = theme.colors;
  } catch (error) {
    rethrowIfNavigation(error);
    if (error instanceof ApiError && (error.status === 403 || error.status === 404)) {
      redirect(error.status === 404 ? "/themes" : "/forbidden");
    }
    redirectForLoadFailure(error);
  }

  if (!colors) {
    redirect("/themes");
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <BackLink
        href="/themes"
        labelKey="nav.themes"
        title={`Edit ${themeName}`}
      />
      <PageHeader
        title={`Edit ${themeName}`}
        hideTitle
        description={
          description
            ? description
            : "Changes to the active theme apply globally as soon as you save."
        }
      />
      <ThemeEditorForm
        mode="edit"
        themeId={themeId}
        initialName={themeName}
        initialDescription={description}
        initialColors={colors}
        isActive={isActive}
      />
    </div>
  );
}
