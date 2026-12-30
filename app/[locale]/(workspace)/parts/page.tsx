import { VehicleSectionChooser } from "@/features/vehicles/profile/vehicle-section-chooser";

export default async function PartsPage({ params }: PageProps<"/[locale]/parts">) {
  const { locale } = await params;
  return <VehicleSectionChooser locale={locale} section="parts" />;
}
