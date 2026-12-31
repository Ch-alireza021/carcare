import type { ListSearch } from "@/components/searchable-records";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/server/session";
import { VehicleRepairs } from "@/features/repairs/vehicle-repairs";
import { VehicleMaintenance } from "@/features/maintenance/vehicle-maintenance";
import { VehicleParts } from "@/features/parts/vehicle-parts";
import { VehicleDocuments } from "@/features/documents/vehicle-documents";
import { OdometerHistory } from "../odometer-history";
import { readVehicle } from "../server/vehicles";
import { vehicleIdSchema } from "../validation";
import { ProfileNavigation } from "./profile-navigation";
import type { VehicleSection } from "./sections";
import { VehicleOverview } from "./vehicle-overview";
import { VehicleHero } from "./vehicle-hero";
import { VehicleActivity } from "./vehicle-activity";
import type { ActivityFilters } from "./activity-filters";

export async function VehicleProfile({ id, locale, section, activityFilters, search }: {
  id: string; locale: string; section: VehicleSection; activityFilters?: ActivityFilters; search?: ListSearch;
}) {
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  if (!vehicleIdSchema.safeParse(id).success) notFound();
  const vehicle = await readVehicle(user.id, id);
  if (!vehicle) notFound();

  const allowFiles = !user.demoExpiresAt;
  return (
    <div className="space-y-5">
      <div>
        <VehicleHero name={vehicle.name} make={vehicle.make} model={vehicle.model} />
        <ProfileNavigation id={id} active={section} />
      </div>
      {section === "overview" && (
        <>
          <VehicleOverview vehicle={vehicle} allowFiles={allowFiles} />
          {activityFilters && <VehicleActivity userId={user.id} vehicleId={id} locale={locale === "en" ? "en" : "fa"} filters={activityFilters} />}
        </>
      )}
      {section === "odometer" && <OdometerHistory search={search} userId={user.id} vehicleId={id} mileage={vehicle.currentMileage} locale={locale === "en" ? "en" : "fa"} />}
      {section === "repairs" && <VehicleRepairs search={search} userId={user.id} vehicleId={id} allowFiles={allowFiles} />}
      {section === "maintenance" && <VehicleMaintenance search={search} userId={user.id} vehicleId={id} mileage={vehicle.currentMileage} />}
      {section === "parts" && <VehicleParts search={search} userId={user.id} vehicleId={id} mileage={vehicle.currentMileage} />}
      {section === "documents" && <VehicleDocuments search={search} userId={user.id} vehicleId={id} allowFiles={allowFiles} />}
    </div>
  );
}
