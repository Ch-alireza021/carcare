import { VehicleSectionChooser } from "@/features/vehicles/profile/vehicle-section-chooser";

export default async function DocumentsPage({ params }: PageProps<"/[locale]/documents">) {
  const { locale } = await params;
  return <VehicleSectionChooser locale={locale} section="documents" />;
}
