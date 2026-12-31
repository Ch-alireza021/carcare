import { VehicleSectionChooser } from "@/features/vehicles/profile/vehicle-section-chooser";

export default async function PartsPage({ params, searchParams }: PageProps<"/[locale]/parts">) {
  const [{ locale }, search] = await Promise.all([params, searchParams]);
  return <VehicleSectionChooser locale={locale} section="parts" search={search} />;
}
