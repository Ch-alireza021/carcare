import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { WorkspacePageBanner } from "@/features/navigation/workspace-page-banner";
import { getCurrentUser } from "@/features/auth/server/session";
import { NotificationInbox } from "@/features/notifications/inbox";
import { Link } from "@/i18n/navigation";

export default async function NotificationsPage({ params, searchParams }: PageProps<"/[locale]/notifications">) {
  const [{ locale }, search] = await Promise.all([params, searchParams]);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const nav = await getTranslations("nav");
  return (
    <div className="space-y-5">
      <WorkspacePageBanner section="notifications" />
      <Link href="/settings" className="inline-flex min-h-11 items-center text-sm underline">{nav("settings")}</Link>
      <NotificationInbox userId={user.id} search={search} />
    </div>
  );
}
