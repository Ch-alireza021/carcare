import { VehicleProfile } from "@/features/vehicles/profile/vehicle-profile";

export default async function VehiclePage({ params }: PageProps<"/[locale]/vehicles/[id]">) {
  const { id, locale } = await params;
  return <VehicleProfile id={id} locale={locale} section="overview" />;
}
