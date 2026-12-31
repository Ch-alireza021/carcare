import type { ListSearch } from "@/components/searchable-records";
import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { getCurrentUser } from "@/features/auth/server/session";
import { VehicleRepairs } from "@/features/repairs/vehicle-repairs";
import { VehicleMaintenance } from "@/features/maintenance/vehicle-maintenance";
import { VehicleParts } from "@/features/parts/vehicle-parts";
import { VehicleDocuments } from "@/features/documents/vehicle-documents";
import { Link } from "@/i18n/navigation";
import { OdometerHistory } from "../odometer-history";
import { readVehicle } from "../server/vehicles";
import { vehicleIdSchema } from "../validation";
import { ProfileNavigation } from "./profile-navigation";
import type { VehicleSection } from "./sections";
import { VehicleOverview } from "./vehicle-overview";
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

  const nav = await getTranslations("nav");
  const allowFiles = !user.demoExpiresAt;
  return (
    <div className="space-y-5">
      <header className="space-y-2 rounded-2xl bg-slate-900 p-5 text-white sm:p-6">
        <Link href="/vehicles" className="inline-flex min-h-11 items-center gap-2 text-sm text-orange-200 hover:underline">
          <ArrowLeft aria-hidden="true" size={17} className="rtl:rotate-180" />{nav("vehicles")}
        </Link>
        <PageHeading><bdi className="break-all">{vehicle.name}</bdi></PageHeading>
        <p className="break-words text-sm text-slate-200"><bdi>{vehicle.make} {vehicle.model}</bdi></p>
      </header>
      <ProfileNavigation id={id} active={section} />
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
