import { ArrowLeft, CarFront } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { WorkspaceBanner } from "@/components/workspace-banner";
import { Link } from "@/i18n/navigation";
import { VehicleForm } from "./vehicle-form";

export async function VehicleEditor({ vehicle, canUploadPhoto }: Parameters<typeof VehicleForm>[0]) {
  const [t, nav] = await Promise.all([getTranslations("ui"), getTranslations("nav")]);
  return (
    <div className="space-y-5">
      <WorkspaceBanner icon={CarFront} title={t(vehicle ? "editVehicle" : "addVehicle")} back={
        <Link href={vehicle ? `/vehicles/${vehicle.id}` : "/vehicles"} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-slate-100 hover:text-orange-200">
          <ArrowLeft aria-hidden="true" size={18} className="rtl:rotate-180" />
          {vehicle ? <bdi>{vehicle.name}</bdi> : nav("vehicles")}
        </Link>
      } />
      <VehicleForm vehicle={vehicle} canUploadPhoto={canUploadPhoto} />
    </div>
  );
}
