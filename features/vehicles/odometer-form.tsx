"use client";

import { ValidatedField, ValidatedForm } from "@/components/validated-form";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useActionToast } from "@/components/action-toast";
import { useRouter } from "@/i18n/navigation";
import { maximumMileage } from "./validation";

export function OdometerForm({ id, currentMileage }: { id: string; currentMileage: number }) {
  const t = useTranslations("ui");
  const router = useRouter();
  const notify = useActionToast();
  const [status, setStatus] = useState<"saving" | "notIncreasing" | "failed">();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const mileage = Number(new FormData(form).get("mileage"));
    setStatus("saving");
    notify("saving");
    try {
      const response = await fetch(`/api/vehicles/${id}/odometer`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mileage }),
      });
      if (!response.ok) {
        const message = response.status === 409 ? "notIncreasing" : "failed";
        setStatus(message);
        notify("failed", t(message));
        return;
      }

      form.reset();
      setStatus(undefined);
      notify("saved");
      router.refresh();
    } catch {
      setStatus("failed");
      notify("failed");
    }
  }

  if (currentMileage === maximumMileage) return null;

  return (
    <ValidatedForm onSubmit={submit} className="space-y-2" aria-busy={status === "saving"}>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block min-w-0 grow text-sm font-medium">
          {t("newMileage")}
          <ValidatedField>
            <input name="mileage" type="number" inputMode="numeric" min={currentMileage + 1} max={maximumMileage}
              step={1} required className="mt-2 block min-h-12 w-full rounded-xl border border-slate-300 px-3 text-base font-normal" />
          </ValidatedField>
        </label>
        <button disabled={status === "saving"} className="min-h-12 rounded-xl bg-[var(--accent)] px-4 font-semibold">
          {t(status === "saving" ? "saving" : "recordMileage")}
        </button>
      </div>
      {(status === "notIncreasing" || status === "failed") && <p role="alert" className="text-sm text-red-800">{t(status)}</p>}
    </ValidatedForm>
  );
}
