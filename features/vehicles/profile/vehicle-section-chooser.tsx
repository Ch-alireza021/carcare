import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { getCurrentUser } from "@/features/auth/server/session";
import { Link } from "@/i18n/navigation";
import { listVehicles } from "../server/vehicles";
import { vehicleSectionPath } from "./sections";

export async function VehicleSectionChooser({ locale, section }: { locale: string; section: "parts" | "documents" }) {
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const [nav, ui, vehicles] = await Promise.all([
    getTranslations("nav"), getTranslations("ui"), listVehicles(user.id),
  ]);
  return (
    <div className="space-y-5">
      <PageHeading>{nav(section)}</PageHeading>
      {vehicles.length ? (
        <div className="rounded-xl bg-white p-5">
          <h2 className="mb-2 font-semibold">{ui("chooseVehicle")}</h2>
          <ul className="divide-y divide-slate-200">
            {vehicles.map((vehicle) => (
              <li key={vehicle.id}><Link href={vehicleSectionPath(vehicle.id, section)} className="block py-3 underline">{vehicle.name}</Link></li>
            ))}
          </ul>
        </div>
      ) : <Link className="underline" href="/vehicles/new">{ui("addVehicle")}</Link>}
    </div>
  );
}
