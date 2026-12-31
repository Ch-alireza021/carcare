"use client";

import { ValidatedForm } from "@/components/validated-form";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useActionToast } from "@/components/action-toast";
import { useRouter } from "@/i18n/navigation";
import { uploadVehiclePhoto, VehiclePhotoPicker } from "./vehicle-photo-picker";
import { vehiclePhotoUrl } from "./vehicle-photo-url";

export function VehiclePhotoForm({ id, photoKey }: { id: string; photoKey: string | null }) {
  const t = useTranslations("ui");
  const router = useRouter();
  const notify = useActionToast();
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<"saving" | "photoUploadFailed" | "invalidPhoto">();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || status === "saving") return;
    setStatus("saving");
    notify("saving");
    try {
      const error = await uploadVehiclePhoto(id, file);
      if (error) {
        setStatus(error);
        notify("failed", t(error));
        return;
      }
      setFile(null);
      setStatus(undefined);
      notify("saved");
      router.refresh();
    } catch {
      setStatus("photoUploadFailed");
      notify("failed", t("photoUploadFailed"));
    }
  }

  return (
    <ValidatedForm onSubmit={submit} aria-busy={status === "saving"}>
      <fieldset disabled={status === "saving"} className="min-w-0 space-y-3">
        <VehiclePhotoPicker wide file={file} onChange={(next) => {
          setFile(next);
          setStatus(undefined);
        }} existingPhoto={photoKey ? vehiclePhotoUrl(id, photoKey) : undefined} />
        {file && <button className="min-h-11 rounded-xl bg-[var(--accent)] px-4 font-semibold disabled:opacity-60">
          {t(status === "saving" ? "saving" : "uploadPhoto")}
        </button>}
      </fieldset>
      {(status === "photoUploadFailed" || status === "invalidPhoto") && <p role="alert" className="mt-3 text-sm text-red-800">{t(status)}</p>}
    </ValidatedForm>
  );
}
