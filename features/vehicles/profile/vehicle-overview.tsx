import { Gauge, Pencil } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { DeleteVehicleButton } from "../delete-vehicle-button";
import { photoStorageEnabled } from "../server/photo";
import type { readVehicle } from "../server/vehicles";
import { VehicleCover } from "../vehicle-cover";
import { VehiclePhotoForm } from "../vehicle-photo-form";

type Vehicle = NonNullable<Awaited<ReturnType<typeof readVehicle>>>;

export async function VehicleOverview({ vehicle, allowFiles }: { vehicle: Vehicle; allowFiles: boolean }) {
  const [t, format] = await Promise.all([getTranslations("ui"), getFormatter()]);
  const canUpload = allowFiles && photoStorageEnabled();
  const details = {
    make: vehicle.make,
    model: vehicle.model,
    modelYear: vehicle.modelYear ? format.number(vehicle.modelYear, { useGrouping: false }) : "—",
    plate: vehicle.plate || "—",
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <section className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-bold">{t("vehiclePhoto")}</h2>
        {canUpload ? <VehiclePhotoForm id={vehicle.id} photoKey={vehicle.photoKey} /> :
          <div className="overflow-hidden rounded-xl"><VehicleCover {...vehicle} priority /></div>}
      </section>
      <section className="min-w-0 space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-lg font-bold">{t("vehicleDetails")}</h2>
        <dl className="grid grid-cols-2 gap-3">
          <div className="col-span-2 flex items-center gap-4 rounded-xl bg-slate-900 p-4 text-white">
            <Gauge aria-hidden="true" size={26} className="shrink-0 text-orange-300" />
            <div className="min-w-0">
              <dt className="text-sm text-slate-200">{t("currentMileage")}</dt>
              <dd className="break-all text-2xl font-bold tabular-nums">{format.number(vehicle.currentMileage)}</dd>
            </div>
          </div>
          {Object.entries(details).map(([field, value]) => (
            <div key={field} className="min-w-0 rounded-xl bg-slate-50 p-3">
              <dt className="text-sm text-slate-600">{t(field)}</dt>
              <dd className="mt-1 break-words font-semibold"><bdi>{value}</bdi></dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
          <Link href={`/vehicles/${vehicle.id}/edit`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 font-semibold">
            <Pencil aria-hidden="true" size={16} />{t("editVehicle")}
          </Link>
          <DeleteVehicleButton id={vehicle.id} />
        </div>
      </section>
    </div>
  );
}
