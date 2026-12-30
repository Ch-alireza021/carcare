import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PageHeading } from "@/components/page-heading";
import { Link } from "@/i18n/navigation";
import { VehicleForm } from "./vehicle-form";

export async function VehicleEditor({ vehicle, canUploadPhoto }: Parameters<typeof VehicleForm>[0]) {
  const [t, nav] = await Promise.all([getTranslations("ui"), getTranslations("nav")]);
  return (
    <div className="space-y-5">
      <Link href={vehicle ? `/vehicles/${vehicle.id}` : "/vehicles"} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-slate-700 hover:underline">
        <ArrowLeft aria-hidden="true" size={18} className="rtl:rotate-180" />
        {vehicle ? <bdi>{vehicle.name}</bdi> : nav("vehicles")}
      </Link>
      <PageHeading>{t(vehicle ? "editVehicle" : "addVehicle")}</PageHeading>
      <VehicleForm vehicle={vehicle} canUploadPhoto={canUploadPhoto} />
    </div>
  );
}
