import { notFound, redirect } from "next/navigation";
import { isVehicleSection, vehicleSectionPath } from "@/features/vehicles/profile/sections";
import { VehicleProfile } from "@/features/vehicles/profile/vehicle-profile";

export default async function VehicleSectionPage({ params, searchParams }: PageProps<"/[locale]/vehicles/[id]/[section]">) {
  const [{ id, locale, section }, search] = await Promise.all([params, searchParams]);
  if (!isVehicleSection(section)) notFound();
  if (section === "overview") redirect(`/${locale}${vehicleSectionPath(id, section)}`);

  return <VehicleProfile id={id} locale={locale} section={section} search={search} />;
}
