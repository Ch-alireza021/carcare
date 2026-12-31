import { CalendarDays, CarFront, CreditCard, Gauge, ImageIcon, Pencil, Tag } from "lucide-react";
import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { WorkspaceSectionTitle } from "@/components/workspace-section-title";
import { DeleteVehicleButton } from "../delete-vehicle-button";
import type { readVehicle } from "../server/vehicles";
import { VehicleCover } from "../vehicle-cover";
import { VehiclePhotoForm } from "../vehicle-photo-form";

type Vehicle = NonNullable<Awaited<ReturnType<typeof readVehicle>>>;
const detailIcons = { make: CarFront, model: Tag, modelYear: CalendarDays, plate: CreditCard };

export async function VehicleOverview({ vehicle, allowFiles }: { vehicle: Vehicle; allowFiles: boolean }) {
  const [t, format] = await Promise.all([getTranslations("ui"), getFormatter()]);
  const details = {
    make: vehicle.make,
    model: vehicle.model,
    modelYear: vehicle.modelYear ? format.number(vehicle.modelYear, { useGrouping: false }) : "—",
    plate: vehicle.plate || "—",
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <section className="workspace-panel min-w-0 space-y-3 p-4 sm:p-5">
        <WorkspaceSectionTitle icon={ImageIcon}>{t("vehiclePhoto")}</WorkspaceSectionTitle>
        {allowFiles ? <VehiclePhotoForm id={vehicle.id} photoKey={vehicle.photoKey} /> :
          <div className="overflow-hidden rounded-xl"><VehicleCover {...vehicle} priority wide /></div>}
      </section>
      <section className="workspace-panel flex min-w-0 flex-col gap-4 p-4 sm:p-5">
        <WorkspaceSectionTitle icon={CarFront}>{t("vehicleDetails")}</WorkspaceSectionTitle>
        <dl className="grid grid-cols-2 gap-2.5">
          <div className="col-span-2 flex items-center gap-4 rounded-xl bg-gradient-to-br from-slate-900 to-[#142441] p-4 text-white">
            <Gauge aria-hidden="true" size={32} className="shrink-0 text-orange-400" />
            <div className="min-w-0">
              <dt className="text-sm text-slate-200">{t("currentMileage")}</dt>
              <dd className="break-all text-2xl font-bold tabular-nums">{format.number(vehicle.currentMileage)}</dd>
            </div>
          </div>
          {(Object.keys(details) as (keyof typeof details)[]).map((field) => {
            const Icon = detailIcons[field];
            return (
              <div key={field} className="flex min-w-0 items-center gap-2 rounded-xl bg-[#eaf0fa] p-3">
                <Icon size={19} aria-hidden="true" className="shrink-0 text-slate-600" />
                <div className="min-w-0">
                  <dt className="text-xs text-slate-600 sm:text-sm">{t(field)}</dt>
                  <dd className="mt-0.5 break-words font-bold"><bdi>{details[field]}</bdi></dd>
                </div>
              </div>
            );
          })}
        </dl>
        <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4">
          <Link href={`/vehicles/${vehicle.id}/edit`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 font-semibold">
            <Pencil aria-hidden="true" size={16} />{t("editVehicle")}
          </Link>
          <DeleteVehicleButton id={vehicle.id} />
        </div>
      </section>
    </div>
  );
}
