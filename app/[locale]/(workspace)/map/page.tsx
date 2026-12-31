import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { getCurrentUser } from "@/features/auth/server/session";
import { MechanicMap } from "@/features/mechanics/map/mechanic-map";
import { readDirectory } from "@/features/mechanics/server/mechanics";
import { mapSettings } from "@/features/mechanics/server/map-settings";

export default async function MechanicMapPage({ params, searchParams }: PageProps<"/[locale]/map">) {
  const [{ locale }, search] = await Promise.all([params, searchParams]);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const [nav, data] = await Promise.all([getTranslations("nav"), readDirectory(user.id)]);
  const language = locale === "fa" ? "fa" : "en";
  const points = data.records.flatMap((record) => record.location ? [{
    id: record.id, name: record.name, specialties: record.specialties,
    createdOn: record.createdAt.toISOString().slice(0, 10), ...record.location,
  }] : []);
  const destination = points.find((point) => point.id === search.mechanic);
  return (
    <div className="space-y-5">
      <PageHeading>{nav("map")}</PageHeading>
      <MechanicMap key={destination?.id} points={points} catalog={data.catalog.map((item) => ({ id: item.id, label: item[language] }))}
        initialDestination={destination} {...mapSettings()} />
    </div>
  );
}
