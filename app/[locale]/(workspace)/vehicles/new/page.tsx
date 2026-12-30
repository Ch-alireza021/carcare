import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { getCurrentUser } from "@/features/auth/server/session";
import { VehicleForm } from "@/features/vehicles/vehicle-form";

export default async function NewVehiclePage({ params }: PageProps<"/[locale]/vehicles/new">) {
  const { locale } = await params;
  if (!(await getCurrentUser())) redirect(`/${locale}/login`);
  const t = await getTranslations("ui");
  return <div className="space-y-5"><PageHeading>{t("addVehicle")}</PageHeading><VehicleForm /></div>;
}
