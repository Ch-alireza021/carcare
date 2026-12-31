"use client";

import { ValidatedField, ValidatedForm } from "@/components/validated-form";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useActionToast } from "@/components/action-toast";
import { useCloseRecordDialog } from "@/components/record-dialog";
import { DateField } from "@/components/date-field";
import { useRouter } from "@/i18n/navigation";
import { maximumMileage } from "@/features/vehicles/validation";
import { createMaintenanceSchema, maintenanceSchema } from "./validation";

const input = "mt-1 block min-h-11 w-full rounded-lg border border-slate-400 px-3 py-2";
const modes = ["keep", "set", "stop"] as const;

export function MaintenanceForm({ vehicleId, today, mileage, types, record }: {
  vehicleId: string; today: string; mileage: number; types: { id: string; name: string }[];
  record?: { id: string; typeId: string | null; customName: string | null; performedOn: string; mileage: number | null; notes: string | null };
}) {
  const t = useTranslations("maintenance");
  const ui = useTranslations("ui");
  const router = useRouter();
  const notify = useActionToast();
  const closeDialog = useCloseRecordDialog();
  const [mode, setMode] = useState<(typeof modes)[number]>("keep");
  const [typeIds, setTypeIds] = useState<string[]>([]);
  const [other, setOther] = useState(false);
  const [missingItem, setMissingItem] = useState(false);
  const canSchedule = record ? record.typeId !== null : typeIds.length > 0;
  const scheduleMode = canSchedule ? mode : "keep";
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
    if (!record && typeIds.length === 0 && !other) {
      setMissingItem(true);
      form.querySelector<HTMLInputElement>('fieldset input[type="checkbox"]')?.focus();
      return;
    }
    const details = {
      performedOn: values.get("performedOn"),
      mileage: numeric("mileage"),
      intervalDays: numeric("intervalDays"),
      intervalKm: numeric("intervalKm"),
      scheduleMode,
      notes: values.get("notes"),
      customName: values.get("customName"),
    };
    const result = record
      ? maintenanceSchema.safeParse({ ...details, typeId: record.typeId })
      : createMaintenanceSchema.safeParse({ ...details, typeIds });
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
        setTypeIds([]);
        setOther(false);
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
      {!record && <fieldset className="min-w-0 space-y-2">
        <legend className="text-sm font-semibold">{t("items")}</legend>
        <p className="text-sm text-slate-600">{t("chooseItems")}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {types.map((type) => (
            <label key={type.id} className="flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <input type="checkbox" name="typeId" value={type.id} checked={typeIds.includes(type.id)} onChange={(event) => {
                const checked = event.target.checked;
                setTypeIds((selected) => checked ? [...selected, type.id] : selected.filter((id) => id !== type.id));
                setMissingItem(false);
              }} />
              {type.name}
            </label>
          ))}
          <label className="flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <input type="checkbox" checked={other} onChange={(event) => {
              setOther(event.target.checked);
              setMissingItem(false);
            }} />
            {t("other")}
          </label>
        </div>
        {missingItem && <p role="alert" className="text-sm text-red-800">{t("chooseAtLeastOne")}</p>}
      </fieldset>}
      {(other || record?.typeId === null) && <label className="block text-sm">{t("customName")}
        <ValidatedField>
          <input name="customName" required pattern={".*\\S.*"} maxLength={120} className={input} defaultValue={record?.customName ?? ""} />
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
      {canSchedule && <label className="block text-sm">{t("schedule")}
        <select className={input} value={mode} onChange={(event) => {
          const selected = modes.find((value) => value === event.target.value);
          if (selected) setMode(selected);
        }}>{modes.map((value) => <option key={value} value={value}>{t(value)}</option>)}</select>
      </label>}
      {scheduleMode === "set" && <div className="grid gap-3 sm:grid-cols-2">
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
