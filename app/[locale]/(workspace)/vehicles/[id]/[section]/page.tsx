import { notFound, redirect } from "next/navigation";
import { isVehicleSection, vehicleSectionPath } from "@/features/vehicles/profile/sections";
import { VehicleProfile } from "@/features/vehicles/profile/vehicle-profile";

export default async function VehicleSectionPage({ params }: PageProps<"/[locale]/vehicles/[id]/[section]">) {
  const { id, locale, section } = await params;
  if (!isVehicleSection(section)) notFound();
  if (section === "overview") redirect(`/${locale}${vehicleSectionPath(id, section)}`);

  return <VehicleProfile id={id} locale={locale} section={section} />;
}
