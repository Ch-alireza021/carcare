"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { maximumMileage } from "./validation";
import { uploadVehiclePhoto, VehiclePhotoPicker } from "./vehicle-photo-picker";
import { vehiclePhotoUrl } from "./vehicle-photo-url";

type Vehicle = {
  id: string;
  name: string;
  make: string;
  model: string;
  modelYear: number | null;
  plate: string | null;
  photoKey: string | null;
};

const fields = ["name", "make", "model", "plate"] as const;
const vehicleInput = "mt-2 block min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-normal";

export function VehicleForm({ vehicle, canUploadPhoto }: { vehicle?: Vehicle; canUploadPhoto: boolean }) {
  const t = useTranslations("ui");
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [savedId, setSavedId] = useState<string>();
  const [status, setStatus] = useState<"saving" | "failed" | "invalid" | "invalidPhoto" | "photoUploadFailed">();

  function openVehicle(id: string) {
    router.replace(`/vehicles/${id}`);
    router.refresh();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "saving") return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    let id = savedId;
    setStatus("saving");
    try {
      if (!id) {
        const response = await fetch(vehicle ? `/api/vehicles/${vehicle.id}` : "/api/vehicles", {
          method: vehicle ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            ...values,
            modelYear: values.modelYear ? Number(values.modelYear) : null,
            ...(vehicle ? {} : { currentMileage: Number(values.currentMileage) }),
          }),
        });
        if (!response.ok) {
          setStatus(response.status === 400 ? "invalid" : "failed");
          return;
        }
        id = ((await response.json()) as { id: string }).id;
        setSavedId(id);
      }
      if (file) {
        const error = await uploadVehiclePhoto(id, file);
        if (error) {
          setStatus(error);
          return;
        }
      }
      openVehicle(id);
    } catch {
      setStatus(id ? "photoUploadFailed" : "failed");
    }
  }

  return (
    <form className="space-y-5" onSubmit={submit} aria-busy={status === "saving"}>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <fieldset disabled={status === "saving" || Boolean(savedId)} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-lg font-bold">{t("vehicleDetails")}</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {fields.map((field) => (
              <label key={field} className={`block text-sm font-medium ${field === "name" ? "sm:col-span-2" : ""}`}>
                {t(field)}
                <input name={field} dir="auto" required={field !== "plate"} maxLength={field === "plate" ? 32 : 100} defaultValue={vehicle?.[field] ?? ""} className={vehicleInput} />
              </label>
            ))}
            <label className="block text-sm font-medium">
              {t("modelYear")}
              <input name="modelYear" type="number" inputMode="numeric" min={1886} max={2100} defaultValue={vehicle?.modelYear ?? ""} className={vehicleInput} />
            </label>
            {!vehicle && (
              <label className="block text-sm font-medium sm:col-span-2">
                {t("currentMileage")}
                <input name="currentMileage" type="number" inputMode="numeric" min={0} max={maximumMileage} defaultValue={0} required className={vehicleInput} />
              </label>
            )}
          </div>
        </fieldset>
        <fieldset disabled={status === "saving"} className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-lg font-bold">{t("optionalVehiclePhoto")}</h2>
          {canUploadPhoto ? <VehiclePhotoPicker file={file} onChange={(next) => {
            setFile(next);
            setStatus(undefined);
          }} existingPhoto={vehicle?.photoKey ? vehiclePhotoUrl(vehicle.id, vehicle.photoKey) : undefined} /> :
            <p className="text-sm text-slate-600">{t("photoUnavailable")}</p>}
        </fieldset>
      </div>
      {status && status !== "saving" && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">
        {t(status === "photoUploadFailed" && savedId ? "photoSaveIncomplete" : status)}
      </p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={status === "saving"} className="min-h-11 rounded-xl bg-[var(--accent)] px-5 font-semibold disabled:opacity-60">
          {t(status === "saving" ? "saving" : savedId ? (file ? "retryPhoto" : "viewVehicle") : "save")}
        </button>
        {status !== "saving" && <Link href={savedId ? `/vehicles/${savedId}` : vehicle ? `/vehicles/${vehicle.id}` : "/vehicles"}
          className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-4 font-medium">
          {t(savedId ? "continueWithoutPhoto" : "cancelVehicleEdit")}
        </Link>}
      </div>
    </form>
  );
}
