import { VehicleSectionChooser } from "@/features/vehicles/profile/vehicle-section-chooser";

export default async function RepairsPage({ params, searchParams }: PageProps<"/[locale]/repairs">) {
  const [{ locale }, search] = await Promise.all([params, searchParams]);
  return <VehicleSectionChooser locale={locale} section="repairs" search={search} />;
}
