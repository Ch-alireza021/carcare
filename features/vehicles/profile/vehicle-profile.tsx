import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { getCurrentUser } from "@/features/auth/server/session";
import { VehicleRepairs } from "@/features/repairs/vehicle-repairs";
import { VehicleMaintenance } from "@/features/maintenance/vehicle-maintenance";
import { VehicleParts } from "@/features/parts/vehicle-parts";
import { Link } from "@/i18n/navigation";
import { OdometerHistory } from "../odometer-history";
import { readVehicle } from "../server/vehicles";
import { vehicleIdSchema } from "../validation";
import { ProfileNavigation } from "./profile-navigation";
import type { VehicleSection } from "./sections";
import { VehicleOverview } from "./vehicle-overview";
import { VehicleActivity } from "./vehicle-activity";

export async function VehicleProfile({ id, locale, section }: {
  id: string; locale: string; section: VehicleSection;
}) {
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  if (!vehicleIdSchema.safeParse(id).success) notFound();
  const vehicle = await readVehicle(user.id, id);
  if (!vehicle) notFound();

  const t = await getTranslations("ui");
  const nav = await getTranslations("nav");
  return (
    <div className="space-y-5">
      <Link href="/vehicles" className="text-sm underline">{nav("vehicles")}</Link>
      <PageHeading>{vehicle.name}</PageHeading>
      <ProfileNavigation id={id} active={section} />
      {section === "overview" && (
        <>
          <VehicleOverview vehicle={vehicle} />
          <VehicleActivity userId={user.id} vehicleId={id} locale={locale === "en" ? "en" : "fa"} />
        </>
      )}
      {section === "odometer" && <OdometerHistory userId={user.id} vehicleId={id} mileage={vehicle.currentMileage} locale={locale === "en" ? "en" : "fa"} />}
      {section === "repairs" && <VehicleRepairs userId={user.id} vehicleId={id} />}
      {section === "maintenance" && <VehicleMaintenance userId={user.id} vehicleId={id} mileage={vehicle.currentMileage} />}
      {section === "parts" && <VehicleParts userId={user.id} vehicleId={id} mileage={vehicle.currentMileage} />}
      {section === "documents" && (
        <section className="space-y-2 rounded-xl bg-white p-5">
          <h2 className="font-bold">{nav(section)}</h2>
          <p className="text-sm text-slate-600">{t("pending")}</p>
        </section>
      )}
    </div>
  );
}
