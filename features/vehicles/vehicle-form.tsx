"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";

type Vehicle = {
  id: string;
  name: string;
  make: string;
  model: string;
  modelYear: number | null;
  plate: string | null;
};

const fields = ["name", "make", "model", "plate"] as const;
const input = "mt-1 block min-h-11 w-full rounded-lg border border-slate-400 px-3";

export function VehicleForm({ vehicle }: { vehicle?: Vehicle }) {
  const t = useTranslations("ui");
  const router = useRouter();
  const [status, setStatus] = useState<"saving" | "failed" | "invalid">();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setStatus("saving");
    try {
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
      const result = await response.json() as { id: string };
      router.replace(`/vehicles/${result.id}`);
      router.refresh();
    } catch {
      setStatus("failed");
    }
  }

  return (
    <form className="max-w-lg space-y-4 rounded-xl bg-white p-5" onSubmit={submit} aria-busy={status === "saving"}>
      {fields.map((field) => (
        <label key={field} className="block text-sm">
          {t(field)}
          <input name={field} required={field !== "plate"} maxLength={field === "plate" ? 32 : 100} defaultValue={vehicle?.[field] ?? ""} className={input} />
        </label>
      ))}
      <label className="block text-sm">
        {t("modelYear")}
        <input name="modelYear" type="number" min={1886} max={2100} defaultValue={vehicle?.modelYear ?? ""} className={input} />
      </label>
      {!vehicle && (
        <label className="block text-sm">
          {t("currentMileage")}
          <input name="currentMileage" type="number" min={0} max={2147483647} defaultValue={0} required className={input} />
        </label>
      )}
      <button disabled={status === "saving"} className="min-h-11 rounded-lg bg-[var(--accent)] px-4 font-semibold">
        {t(status === "saving" ? "saving" : "save")}
      </button>
      {status && status !== "saving" && <p role="alert" className="text-sm text-red-800">{t(status)}</p>}
    </form>
  );
}
