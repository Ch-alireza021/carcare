"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { uploadVehiclePhoto, VehiclePhotoPicker } from "./vehicle-photo-picker";
import { vehiclePhotoUrl } from "./vehicle-photo-url";

export function VehiclePhotoForm({ id, photoKey }: { id: string; photoKey: string | null }) {
  const t = useTranslations("ui");
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"saving" | "saved" | "photoUploadFailed" | "invalidPhoto">();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || status === "saving") return;
    setStatus("saving");
    try {
      const error = await uploadVehiclePhoto(id, file);
      if (error) {
        setStatus(error);
        return;
      }
      setFile(null);
      setStatus("saved");
      router.refresh();
    } catch {
      setStatus("photoUploadFailed");
    }
  }

  return (
    <form onSubmit={submit} aria-busy={status === "saving"}>
      <fieldset disabled={status === "saving"} className="min-w-0 space-y-3">
        <VehiclePhotoPicker file={file} onChange={(next) => {
          setFile(next);
          setStatus(undefined);
        }} existingPhoto={photoKey ? vehiclePhotoUrl(id, photoKey) : undefined} />
        {file && <button className="min-h-11 rounded-xl bg-[var(--accent)] px-4 font-semibold disabled:opacity-60">
          {t(status === "saving" ? "saving" : "uploadPhoto")}
        </button>}
      </fieldset>
      {status === "saved" && <p role="status" className="mt-3 text-sm text-green-800">{t("saved")}</p>}
      {(status === "photoUploadFailed" || status === "invalidPhoto") && <p role="alert" className="mt-3 text-sm text-red-800">{t(status)}</p>}
    </form>
  );
}
