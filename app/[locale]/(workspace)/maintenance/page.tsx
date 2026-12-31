import { VehicleSectionChooser } from "@/features/vehicles/profile/vehicle-section-chooser";

export default async function MaintenancePage({ params, searchParams }: PageProps<"/[locale]/maintenance">) {
  const [{ locale }, search] = await Promise.all([params, searchParams]);
  return <VehicleSectionChooser locale={locale} section="maintenance" search={search} />;
}
