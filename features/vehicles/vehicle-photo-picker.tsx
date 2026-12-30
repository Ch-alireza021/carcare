"use client";

import { Camera, ImagePlus } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useId, useState } from "react";

const photoTypes = ["image/jpeg", "image/png", "image/webp"];
const maxPhotoBytes = 3 * 1024 * 1024;

export function VehiclePhotoPicker({ file, onChange, existingPhoto }: {
  file: File | null;
  onChange: (file: File | null) => void;
  existingPhoto?: string;
}) {
  const t = useTranslations("ui");
  const hint = useId();
  const error = useId();
  const [invalid, setInvalid] = useState(false);
  const [preview, setPreview] = useState<string>();

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const src = file ? preview : existingPhoto;
  return (
    <div className="space-y-3">
      <div className="relative grid aspect-[16/9] place-items-center overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50">
        {src ? <Image src={src} alt={t("vehiclePhoto")} fill sizes="(min-width: 1024px) 360px, 100vw" className="object-cover" unoptimized />
          : <Camera aria-hidden="true" size={40} strokeWidth={1.5} className="text-slate-500" />}
      </div>
      <label className="flex min-h-11 w-fit max-w-full cursor-pointer items-center gap-2 rounded-xl border border-slate-300 px-3 text-sm font-semibold hover:bg-slate-50 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-orange-700">
        <ImagePlus aria-hidden="true" size={18} />
        {t(file || existingPhoto ? "changePhoto" : "choosePhoto")}
        <input type="file" accept={photoTypes.join(",")} className="sr-only"
          aria-describedby={invalid ? `${hint} ${error}` : hint} aria-invalid={invalid || undefined}
          onChange={(event) => {
            const next = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (!next) return;
            const valid = photoTypes.includes(next.type) && next.size > 0 && next.size <= maxPhotoBytes;
            setInvalid(!valid);
            if (valid) {
              setPreview(URL.createObjectURL(next));
              onChange(next);
            }
          }} />
      </label>
      {file && <div className="flex flex-wrap items-center gap-x-3 text-sm">
        <bdi className="min-w-0 break-all text-slate-600">{file.name}</bdi>
        <button type="button" className="min-h-11 font-semibold text-slate-800 underline" onClick={() => { setPreview(undefined); onChange(null); setInvalid(false); }}>{t("clearPhotoSelection")}</button>
      </div>}
      <p id={hint} className="text-sm text-slate-600">{t("photoRequirements")}</p>
      {invalid && <p id={error} role="alert" className="text-sm text-red-800">{t("invalidPhoto")}</p>}
    </div>
  );
}

export async function uploadVehiclePhoto(id: string, file: File) {
  const response = await fetch(`/api/vehicles/${id}/photo`, { method: "PUT", body: file });
  return response.ok ? undefined : response.status === 400 ? "invalidPhoto" : "photoUploadFailed";
}
