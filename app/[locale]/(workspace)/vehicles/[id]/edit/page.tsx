import { getTranslations } from "next-intl/server";
import { notFound, redirect } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { getCurrentUser } from "@/features/auth/server/session";
import { readVehicle } from "@/features/vehicles/server/vehicles";
import { VehicleForm } from "@/features/vehicles/vehicle-form";
import { vehicleIdSchema } from "@/features/vehicles/validation";

export default async function EditVehiclePage({ params }: PageProps<"/[locale]/vehicles/[id]/edit">) {
  const { id, locale } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  if (!vehicleIdSchema.safeParse(id).success) notFound();
  const vehicle = await readVehicle(user.id, id);
  if (!vehicle) notFound();
  const t = await getTranslations("ui");
  return <div className="space-y-5"><PageHeading>{t("editVehicle")}</PageHeading><VehicleForm vehicle={vehicle} /></div>;
}
