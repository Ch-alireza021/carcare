"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";

export function VehiclePhotoForm({ id }: { id: string }) {
  const t = useTranslations("ui");
  const [status, setStatus] = useState<"saving" | "failed" | "invalidPhoto">();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = new FormData(event.currentTarget).get("photo");
    if (!(file instanceof File) || file.size === 0 || file.size > 3 * 1024 * 1024) {
      setStatus("invalidPhoto");
      return;
    }
    setStatus("saving");
    try {
      const response = await fetch(`/api/vehicles/${id}/photo`, { method: "PUT", body: file });
      if (response.ok) {
        window.location.reload();
        return;
      }
      setStatus(response.status === 400 ? "invalidPhoto" : "failed");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block text-sm">
        {t("vehiclePhoto")}
        <input type="file" name="photo" accept="image/png,image/jpeg,image/webp" required className="mt-2 block max-w-full" />
      </label>
      <button disabled={status === "saving"} className="min-h-11 rounded-lg bg-[var(--accent)] px-4 font-semibold">
        {t(status === "saving" ? "saving" : "uploadPhoto")}
      </button>
      {status && status !== "saving" && <p role="alert">{t(status)}</p>}
    </form>
  );
}
