import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { getCurrentUser } from "@/features/auth/server/session";
import { MechanicMap } from "@/features/mechanics/map/mechanic-map";
import { readDirectory } from "@/features/mechanics/server/mechanics";

export default async function MechanicMapPage({ params }: PageProps<"/[locale]/map">) {
  const { locale } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const [nav, data] = await Promise.all([getTranslations("nav"), readDirectory(user.id)]);
  const language = locale === "fa" ? "fa" : "en";
  const points = data.records.flatMap((record) => record.location ? [{
    id: record.id, name: record.name, specialties: record.specialties, ...record.location,
  }] : []);
  const tiles = process.env.MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
  const attribution = process.env.MAP_TILE_ATTRIBUTION || '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>';
  return (
    <div className="space-y-5">
      <PageHeading>{nav("map")}</PageHeading>
      <MechanicMap points={points} catalog={data.catalog.map((item) => ({ id: item.id, label: item[language] }))}
        tiles={tiles} attribution={attribution} />
    </div>
  );
}
