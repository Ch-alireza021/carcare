import { redirect } from "next/navigation";
import { WorkspacePageBanner } from "@/features/navigation/workspace-page-banner";
import { getCurrentUser } from "@/features/auth/server/session";
import { MechanicDirectory } from "@/features/mechanics/directory";

export default async function MechanicsPage({ params, searchParams }: PageProps<"/[locale]/mechanics">) {
  const [{ locale }, search] = await Promise.all([params, searchParams]);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  return <div className="space-y-5"><WorkspacePageBanner section="mechanics" /><MechanicDirectory userId={user.id} search={search} /></div>;
}
