import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { getCurrentUser } from "@/features/auth/server/session";
import { listVehicles } from "@/features/vehicles/server/vehicles";
import { Link } from "@/i18n/navigation";

export default async function VehiclesPage({ params }: PageProps<"/[locale]/vehicles">) {
  const { locale } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const vehicles = await listVehicles(user.id);
  const nav = await getTranslations("nav");
  const t = await getTranslations("ui");
  return (
    <div className="space-y-5">
      <PageHeading>{nav("vehicles")}</PageHeading>
      <Link href="/vehicles/new" className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent)] px-4 font-semibold">{t("addVehicle")}</Link>
      {vehicles.length === 0 ? <p>{t("noVehicles")}</p> : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {vehicles.map((vehicle) => (
            <li key={vehicle.id}>
              <Link className="block rounded-xl bg-white p-5" href={`/vehicles/${vehicle.id}`}>
                <strong>{vehicle.name}</strong>
                <span className="mt-1 block text-sm text-slate-600">{vehicle.make} {vehicle.model}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
