import { redirect } from "next/navigation";
import { WorkspacePageBanner } from "@/features/navigation/workspace-page-banner";
import { getCurrentUser } from "@/features/auth/server/session";
import { readPreferences } from "@/features/settings/server/preferences";
import { SettingsForm } from "@/features/settings/settings-form";

export default async function SettingsPage({ params }: PageProps<"/[locale]/settings">) {
  const { locale } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const preferences = await readPreferences(user.id, locale === "en" ? "en" : "fa");
  return (
    <div className="space-y-5">
      <WorkspacePageBanner section="settings" />
      <SettingsForm preferences={preferences} />
    </div>
  );
}
