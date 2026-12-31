import { SearchableRecords } from "@/components/searchable-records";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { getCurrentUser } from "@/features/auth/server/session";
import { listVehicles } from "@/features/vehicles/server/vehicles";
import { vehicleSectionPath } from "@/features/vehicles/profile/sections";
import { Link } from "@/i18n/navigation";

export default async function RepairsPage({ params, searchParams }: PageProps<"/[locale]/repairs">) {
  const [{ locale }, search] = await Promise.all([params, searchParams]);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const [nav, t, vehicles] = await Promise.all([
    getTranslations("nav"), getTranslations("repairs"), listVehicles(user.id),
  ]);

  return (
    <div className="space-y-5">
      <PageHeading>{nav("repairs")}</PageHeading>
      {vehicles.length ? (
        <div className="rounded-xl bg-white p-5">
          <h2 className="mb-2 font-semibold">{t("chooseVehicle")}</h2>
          <SearchableRecords records={vehicles} search={search} day={(vehicle) => vehicle.createdAt.toISOString().slice(0, 10)}
            keywords={(vehicle) => [vehicle.name, vehicle.make, vehicle.model, vehicle.plate]} empty={null}>
            {(visible) => <ul className="divide-y divide-slate-200">
              {visible.map((vehicle) => (
                <li key={vehicle.id}><Link href={vehicleSectionPath(vehicle.id, "repairs")} className="block py-3 underline">{vehicle.name}</Link></li>
              ))}
            </ul>}
          </SearchableRecords>
        </div>
      ) : <Link className="underline" href="/vehicles/new">{(await getTranslations("ui"))("addVehicle")}</Link>}
    </div>
  );
}
