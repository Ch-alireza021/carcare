"use client";

import { ValidatedField, ValidatedForm } from "@/components/validated-form";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useActionToast } from "@/components/action-toast";
import { useCloseRecordDialog } from "@/components/record-dialog";
import { DateField } from "@/components/date-field";
import { useRouter } from "@/i18n/navigation";
import { repairSchema, repairStatuses, type RepairValues } from "./validation";

const inputClass = "mt-1 block min-h-11 w-full rounded-lg border border-slate-400 px-3 py-2";

export function RepairForm({ vehicleId, today, repair }: {
  vehicleId: string; today: string; repair?: RepairValues & { id: string };
}) {
  const t = useTranslations("repairs");
  const ui = useTranslations("ui");
  const router = useRouter();
  const notify = useActionToast();
  const closeDialog = useCloseRecordDialog();
  const [status, setStatus] = useState<RepairValues["status"]>(repair?.status ?? "new");
  const [openedOn, setOpenedOn] = useState(repair?.openedOn ?? today);
  const [feedback, setFeedback] = useState<"saving" | "invalid" | "failed">();
  const path = `/api/vehicles/${vehicleId}/repairs${repair ? `/${repair.id}` : ""}`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const input = repairSchema.safeParse({
      ...values,
      completedOn: values.completedOn || null,
      amountRials: values.amountRials || null,
    });
    if (!input.success) {
      setFeedback("invalid");
      return;
    }
    setFeedback("saving");
    notify("saving");

    try {
      const response = await fetch(path, {
        method: repair ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input.data),
      });
      if (!response.ok) {
        setFeedback(response.status === 400 ? "invalid" : "failed");
        notify("failed", ui(response.status === 400 ? "invalid" : "failed"));
        return;
      }
      if (!repair) {
        form.reset();
        setStatus("new");
        setOpenedOn(today);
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
      const response = await fetch(path, { method: "DELETE" });
      if (!response.ok) throw new Error("Delete failed");
      closeDialog?.();
      notify("deleted");
      router.refresh();
    } catch {
      setFeedback("failed");
      notify("failed");
    }
  }

  return (
    <ValidatedForm className="space-y-4" aria-label={t(repair ? "edit" : "add")} aria-busy={feedback === "saving"} onSubmit={submit}>
      <label className="block text-sm">{t("title")}
        <ValidatedField>
          <input name="title" defaultValue={repair?.title} maxLength={120} required pattern={String.raw`.*\S.*`} className={inputClass} />
        </ValidatedField>
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm">{t("status")}
          <select name="status" value={status} onChange={(event) => {
            const nextStatus = repairStatuses.find((value) => value === event.target.value);
            if (nextStatus) setStatus(nextStatus);
          }} className={inputClass}>
            {repairStatuses.map((value) => <option key={value} value={value}>{t(value)}</option>)}
          </select>
        </label>
        <DateField label={t("openedOn")} name="openedOn" defaultValue={repair?.openedOn ?? today}
          onDateChange={setOpenedOn} required className={inputClass} />
        {status === "completed" && <DateField label={t("completedOn")} name="completedOn"
          defaultValue={repair?.completedOn ?? today} min={openedOn || undefined} required className={inputClass} />}
        <label className="block text-sm">{t("cost")}
          <ValidatedField>
            <input name="amountRials" inputMode="numeric" pattern="[0-9]{1,15}" maxLength={15}
              defaultValue={repair?.amountRials ?? ""} className={inputClass} />
          </ValidatedField>
        </label>
      </div>
      <label className="block text-sm">{t("description")}
        <ValidatedField>
          <textarea name="description" rows={3} maxLength={2000} defaultValue={repair?.description} className={inputClass} />
        </ValidatedField>
      </label>
      <div className="flex flex-wrap gap-3">
        <button disabled={feedback === "saving"} className="min-h-11 rounded-lg bg-[var(--accent)] px-4 font-semibold">
          {ui(feedback === "saving" ? "saving" : "save")}
        </button>
        {repair && <button type="button" disabled={feedback === "saving"} onClick={remove} className="min-h-11 px-2 text-sm font-semibold text-red-800">{t("delete")}</button>}
      </div>
      {feedback && feedback !== "saving" && <p role="alert">{ui(feedback)}</p>}
    </ValidatedForm>
  );
}
