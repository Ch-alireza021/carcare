import { VehicleSectionChooser } from "@/features/vehicles/profile/vehicle-section-chooser";

export default async function DocumentsPage({ params, searchParams }: PageProps<"/[locale]/documents">) {
  const [{ locale }, search] = await Promise.all([params, searchParams]);
  return <VehicleSectionChooser locale={locale} section="documents" search={search} />;
}
