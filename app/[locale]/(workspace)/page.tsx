import { Dashboard } from "@/features/dashboard/dashboard";
import { getCurrentUser } from "@/features/auth/server/session";

export default async function DashboardPage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  const user = await getCurrentUser();
  return <Dashboard userId={user?.id} locale={locale === "en" ? "en" : "fa"} />;
}
