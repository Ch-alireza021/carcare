import { VehicleProfile } from "@/features/vehicles/profile/vehicle-profile";
import { readActivityFilters } from "@/features/vehicles/profile/activity-filters";

export default async function VehiclePage({ params, searchParams }: PageProps<"/[locale]/vehicles/[id]">) {
  const [{ id, locale }, search] = await Promise.all([params, searchParams]);
  return <VehicleProfile id={id} locale={locale} section="overview" activityFilters={readActivityFilters(search)} />;
}
