import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { getCurrentUser } from "@/features/auth/server/session";
import { MechanicDirectory } from "@/features/mechanics/directory";

export default async function MechanicsPage({ params, searchParams }: PageProps<"/[locale]/mechanics">) {
  const [{ locale }, search] = await Promise.all([params, searchParams]);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const nav = await getTranslations("nav");
  return <div className="space-y-5"><PageHeading>{nav("mechanics")}</PageHeading><MechanicDirectory userId={user.id} search={search} /></div>;
}
