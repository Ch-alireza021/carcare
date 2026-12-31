"use client";

import { ValidatedField, ValidatedForm } from "@/components/validated-form";
import { useState, type FormEvent } from "react";
import { Camera, CarFront, ClipboardList, Save } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionToast } from "@/components/action-toast";
import { Link, useRouter } from "@/i18n/navigation";
import { maximumMileage } from "./validation";
import { VehicleIdentityFields } from "./vehicle-identity-fields";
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

const vehicleInput = "mt-2 block min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-normal";

export function VehicleForm({ vehicle, canUploadPhoto }: { vehicle?: Vehicle; canUploadPhoto: boolean }) {
  const t = useTranslations("ui");
  const router = useRouter();
  const notify = useActionToast();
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
    notify("saving");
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
          const error = response.status === 400 ? "invalid" : "failed";
          setStatus(error);
          notify("failed", t(error));
          return;
        }
        id = ((await response.json()) as { id: string }).id;
        setSavedId(id);
      }
      if (file) {
        const error = await uploadVehiclePhoto(id, file);
        if (error) {
          setStatus(error);
          notify("failed", t(error === "photoUploadFailed" ? "photoSaveIncomplete" : error));
          return;
        }
      }
      notify("saved");
      openVehicle(id);
    } catch {
      setStatus(id ? "photoUploadFailed" : "failed");
      notify("failed", t(id ? "photoSaveIncomplete" : "failed"));
    }
  }

  return (
    <ValidatedForm className="space-y-5" onSubmit={submit} aria-busy={status === "saving"}>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <fieldset disabled={status === "saving" || Boolean(savedId)} className="min-w-0 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <section aria-labelledby="vehicle-identity-heading" className="space-y-5 p-4 sm:p-6">
            <h2 id="vehicle-identity-heading" className="flex items-center gap-3 text-lg font-bold">
              <span className="rounded-lg bg-orange-100 p-2 text-orange-900"><CarFront aria-hidden="true" size={20} /></span>
              {t("vehicleIdentity")}
            </h2>
            <VehicleIdentityFields initialMake={vehicle?.make ?? ""} initialModel={vehicle?.model ?? ""} />
          </section>
          <section aria-labelledby="vehicle-record-heading" className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6">
            <h2 id="vehicle-record-heading" className="flex items-center gap-3 text-lg font-bold sm:col-span-2">
              <span className="rounded-lg bg-slate-100 p-2 text-slate-700"><ClipboardList aria-hidden="true" size={20} /></span>
              {t("vehicleRecordDetails")}
            </h2>
            <label className="block text-sm font-semibold sm:col-span-2">
              {t("name")}
              <ValidatedField>
                <input name="name" dir="auto" required maxLength={100} defaultValue={vehicle?.name ?? ""} placeholder={t("vehicleNameExample")} className={vehicleInput} />
              </ValidatedField>
            </label>
            <label className="block text-sm font-semibold">
              {t("plate")}
              <ValidatedField>
                <input name="plate" dir="auto" maxLength={32} defaultValue={vehicle?.plate ?? ""} className={vehicleInput} />
              </ValidatedField>
            </label>
            <label className="block text-sm font-semibold">
              {t("modelYear")}
              <ValidatedField>
                <input name="modelYear" type="number" inputMode="numeric" min={1886} max={2100} defaultValue={vehicle?.modelYear ?? ""} className={vehicleInput} />
              </ValidatedField>
            </label>
            {!vehicle && (
              <label className="block text-sm font-semibold sm:col-span-2">
                {t("currentMileage")}
                <ValidatedField>
                  <input name="currentMileage" type="number" inputMode="numeric" min={0} max={maximumMileage} defaultValue={0} required className={vehicleInput} />
                </ValidatedField>
              </label>
            )}
          </section>
        </fieldset>
        <fieldset disabled={status === "saving"} className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-6">
          <h2 className="flex items-center gap-3 text-lg font-bold">
            <span className="rounded-lg bg-white p-2 text-slate-700"><Camera aria-hidden="true" size={20} /></span>
            {t("optionalVehiclePhoto")}
          </h2>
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
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:p-4">
        <button type="submit" disabled={status === "saving"} className="inline-flex min-h-12 grow items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 font-semibold text-white hover:bg-slate-800 disabled:opacity-60 sm:grow-0">
          <Save aria-hidden="true" size={17} />
          {t(status === "saving" ? "saving" : savedId ? (file ? "retryPhoto" : "viewVehicle") : "save")}
        </button>
        {status !== "saving" && <Link href={savedId ? `/vehicles/${savedId}` : vehicle ? `/vehicles/${vehicle.id}` : "/vehicles"}
          className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-4 font-medium">
          {t(savedId ? "continueWithoutPhoto" : "cancelVehicleEdit")}
        </Link>}
      </div>
    </ValidatedForm>
  );
}
