import { getFormatter, getTranslations } from "next-intl/server";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { getCurrentUser } from "@/features/auth/server/session";
import { DeleteVehicleButton } from "@/features/vehicles/delete-vehicle-button";
import { OdometerHistory } from "@/features/vehicles/odometer-history";
import { readVehicle } from "@/features/vehicles/server/vehicles";
import { photoStorageEnabled } from "@/features/vehicles/server/photo";
import { VehiclePhotoForm } from "@/features/vehicles/vehicle-photo-form";
import { vehicleIdSchema } from "@/features/vehicles/validation";
import { Link } from "@/i18n/navigation";

export default async function VehiclePage({ params }: PageProps<"/[locale]/vehicles/[id]">) {
  const { id, locale } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  if (!vehicleIdSchema.safeParse(id).success) notFound();
  const vehicle = await readVehicle(user.id, id);
  if (!vehicle) notFound();

  const t = await getTranslations("ui");
  const nav = await getTranslations("nav");
  const format = await getFormatter();
  return (
    <div className="space-y-5">
      <Link href="/vehicles" className="text-sm underline">{nav("vehicles")}</Link>
      <PageHeading>{vehicle.name}</PageHeading>
      {photoStorageEnabled() && (
        <section className="space-y-4 rounded-xl bg-white p-5">
          {vehicle.photoKey && <Image src={`/api/vehicles/${id}/photo`} alt={vehicle.name} width={640} height={360} className="h-auto rounded-lg" unoptimized />}
          <VehiclePhotoForm id={id} />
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
        <Link href={`/vehicles/${id}/edit`} className="inline-flex min-h-11 items-center rounded-lg bg-[var(--accent)] px-4 font-semibold">{t("editVehicle")}</Link>
        <DeleteVehicleButton id={id} />
      </div>
      <OdometerHistory userId={user.id} vehicleId={id} mileage={vehicle.currentMileage} locale={locale === "en" ? "en" : "fa"} />
      {(["repairs", "maintenance", "parts", "documents"] as const).map((section) => (
        <details key={section} className="rounded-xl bg-white p-4">
          <summary className="cursor-pointer font-semibold">{nav(section)}</summary>
          <p className="mt-3 text-sm text-slate-600">{t("pending")}</p>
        </details>
      ))}
    </div>
  );
}
