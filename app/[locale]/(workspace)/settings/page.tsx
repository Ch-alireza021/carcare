import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { getCurrentUser } from "@/features/auth/server/session";
import { readPreferences } from "@/features/settings/server/preferences";
import { SettingsForm } from "@/features/settings/settings-form";

export default async function SettingsPage({ params }: PageProps<"/[locale]/settings">) {
  const { locale } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const nav = await getTranslations("nav");
  const preferences = await readPreferences(user.id, locale === "en" ? "en" : "fa");
  return (
    <div className="space-y-5">
      <PageHeading>{nav("settings")}</PageHeading>
      <SettingsForm preferences={preferences} />
    </div>
  );
}
