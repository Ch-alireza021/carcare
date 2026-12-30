import { getFormatter, getTranslations } from "next-intl/server";
import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { DeleteVehicleButton } from "../delete-vehicle-button";
import { photoStorageEnabled } from "../server/photo";
import type { readVehicle } from "../server/vehicles";
import { VehiclePhotoForm } from "../vehicle-photo-form";

type Vehicle = NonNullable<Awaited<ReturnType<typeof readVehicle>>>;

export async function VehicleOverview({ vehicle, allowFiles }: { vehicle: Vehicle; allowFiles: boolean }) {
  const t = await getTranslations("ui");
  const format = await getFormatter();
  return (
    <>
      {allowFiles && photoStorageEnabled() && (
        <section className="space-y-4 rounded-xl bg-white p-5">
          {vehicle.photoKey && <Image src={`/api/vehicles/${vehicle.id}/photo`} alt={vehicle.name} width={640} height={360} className="h-auto rounded-lg" unoptimized />}
          <VehiclePhotoForm id={vehicle.id} />
        </section>
      )}
      <dl className="grid gap-3 rounded-xl bg-white p-5 sm:grid-cols-2">
        <div><dt>{t("make")}</dt><dd>{vehicle.make}</dd></div>
        <div><dt>{t("model")}</dt><dd>{vehicle.model}</dd></div>
        <div><dt>{t("modelYear")}</dt><dd>{vehicle.modelYear ? format.number(vehicle.modelYear, { useGrouping: false }) : "—"}</dd></div>
        <div><dt>{t("plate")}</dt><dd>{vehicle.plate || "—"}</dd></div>
        <div><dt>{t("currentMileage")}</dt><dd>{format.number(vehicle.currentMileage)}</dd></div>
      </dl>
      <div className="flex items-center gap-4">
        <Link href={`/vehicles/${vehicle.id}/edit`} className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent)] px-4 font-semibold">{t("editVehicle")}</Link>
        <DeleteVehicleButton id={vehicle.id} />
      </div>
    </>
  );
}
