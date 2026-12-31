"use client";

import { ValidatedField, ValidatedForm } from "@/components/validated-form";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useActionToast } from "@/components/action-toast";
import { useCloseRecordDialog } from "@/components/record-dialog";
import { DateField } from "@/components/date-field";
import { useRouter } from "@/i18n/navigation";
import { maximumMileage } from "@/features/vehicles/validation";
import { maintenanceSchema } from "./validation";

const input = "mt-1 block min-h-11 w-full rounded-lg border border-slate-400 px-3 py-2";
const modes = ["keep", "set", "stop"] as const;

export function MaintenanceForm({ vehicleId, today, mileage, types, record }: {
  vehicleId: string; today: string; mileage: number; types: { id: string; name: string }[];
  record?: { id: string; typeId: string; performedOn: string; mileage: number | null; notes: string | null };
}) {
  const t = useTranslations("maintenance");
  const ui = useTranslations("ui");
  const router = useRouter();
  const notify = useActionToast();
  const closeDialog = useCloseRecordDialog();
  const [mode, setMode] = useState<(typeof modes)[number]>("keep");
  const [feedback, setFeedback] = useState<"saving" | "invalid" | "failed">();
  const path = `/api/vehicles/${vehicleId}/maintenance${record ? `/${record.id}` : ""}`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    function numeric(key: string) {
      const value = values.get(key);
      return value ? Number(value) : null;
    }
    const result = maintenanceSchema.safeParse({
      typeId: record?.typeId ?? values.get("typeId"),
      performedOn: values.get("performedOn"),
      mileage: numeric("mileage"),
      intervalDays: numeric("intervalDays"),
      intervalKm: numeric("intervalKm"),
      scheduleMode: mode,
      notes: values.get("notes"),
    });
    if (!result.success) {
      setFeedback("invalid");
      return;
    }
    setFeedback("saving");
    notify("saving");

    try {
      const response = await fetch(path, {
        method: record ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(result.data),
      });
      if (!response.ok) {
        setFeedback(response.status === 400 ? "invalid" : "failed");
        notify("failed", ui(response.status === 400 ? "invalid" : "failed"));
        return;
      }
      if (!record) {
        form.reset();
        setMode("keep");
      }
      setFeedback(undefined);
      closeDialog?.();
      notify("saved");
      router.refresh();
    } catch {
      setFeedback("failed");
      notify("failed");
    }
  }

  async function remove() {
    if (!window.confirm(t("confirmDelete"))) return;
    setFeedback("saving");
    notify("saving");
    try {
      if (!(await fetch(path, { method: "DELETE" })).ok) throw new Error("Delete failed");
      closeDialog?.();
      notify("deleted");
      router.refresh();
    } catch {
      setFeedback("failed");
      notify("failed");
    }
  }

  return (
    <ValidatedForm className="space-y-4" aria-label={t(record ? "edit" : "add")} aria-busy={feedback === "saving"} onSubmit={submit}>
      {!record && <label className="block text-sm">{t("type")}
        <ValidatedField>
          <select name="typeId" className={input} required defaultValue="">
            <option value="" disabled>{t("select")}</option>
            {types.map((type) => <option key={type.id} value={type.id}>{type.name}</option>)}
          </select>
        </ValidatedField>
      </label>}
      <div className="grid gap-3 sm:grid-cols-2">
        <DateField label={t("performedOn")} name="performedOn" required min="1900-01-01" max="2199-12-31"
          defaultValue={record?.performedOn ?? today} className={input} />
        <label className="block text-sm">{t("serviceMileage")}
          <ValidatedField>
            <input name="mileage" type="number" min={0} max={maximumMileage} defaultValue={record ? record.mileage ?? "" : mileage} className={input} />
          </ValidatedField>
        </label>
      </div>
      <label className="block text-sm">{t("schedule")}
        <select className={input} value={mode} onChange={(event) => {
          const selected = modes.find((value) => value === event.target.value);
          if (selected) setMode(selected);
        }}>{modes.map((value) => <option key={value} value={value}>{t(value)}</option>)}</select>
      </label>
      {mode === "set" && <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">{t("intervalDays")}
          <ValidatedField>
            <input name="intervalDays" type="number" min={1} max={3650} className={input} />
          </ValidatedField>
        </label>
        <label className="block text-sm">{t("intervalKm")}
          <ValidatedField>
            <input name="intervalKm" type="number" min={1} max={maximumMileage} className={input} />
          </ValidatedField>
        </label>
      </div>}
      <label className="block text-sm">{t("notes")}
        <ValidatedField>
          <textarea name="notes" rows={3} maxLength={2000} defaultValue={record?.notes ?? ""} className={input} />
        </ValidatedField>
      </label>
      <div className="flex flex-wrap gap-3">
        <button disabled={feedback === "saving"} className="min-h-11 rounded-lg bg-[var(--accent)] px-4 font-semibold">
          {ui(feedback === "saving" ? "saving" : "save")}
        </button>
        {record && <button type="button" disabled={feedback === "saving"} onClick={remove} className="min-h-11 px-2 text-sm font-semibold text-red-800">{t("delete")}</button>}
      </div>
      {(feedback === "failed" || feedback === "invalid") && <p role="alert">{ui(feedback)}</p>}
    </ValidatedForm>
  );
}
