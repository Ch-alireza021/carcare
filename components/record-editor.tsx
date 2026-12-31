"use client";

import { ValidatedForm } from "@/components/validated-form";
import { useState, type FormEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useActionToast } from "@/components/action-toast";
import { useCloseRecordDialog } from "@/components/record-dialog";
import { useRouter } from "@/i18n/navigation";

export const recordInputClass = "mt-1 block min-h-11 w-full rounded-lg border border-slate-400 px-3 py-2";

export function RecordEditor({ endpoint, existing, label, deleteLabel, confirmation, children, payload }: {
  endpoint: string;
  existing?: boolean;
  label: string;
  deleteLabel: string;
  confirmation: string;
  children: ReactNode;
  payload: (values: FormData) => unknown | null;
}) {
  const t = useTranslations("ui");
  const router = useRouter();
  const notify = useActionToast();
  const closeDialog = useCloseRecordDialog();
  const [status, setStatus] = useState<"saving" | "invalid" | "failed">();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = payload(new FormData(form));
    if (values === null) {
      setStatus("invalid");
      return;
    }
    setStatus("saving");
    notify("saving");
    try {
      const result = await fetch(endpoint, {
        method: existing ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!result.ok) {
        setStatus(result.status === 400 ? "invalid" : "failed");
        notify("failed", t(result.status === 400 ? "invalid" : "failed"));
        return;
      }
      if (!existing) form.reset();
      setStatus(undefined);
      closeDialog?.();
      notify("saved");
      router.refresh();
    } catch {
      setStatus("failed");
      notify("failed");
    }
  }

  async function remove() {
    if (!window.confirm(confirmation)) return;
    setStatus("saving");
    notify("saving");
    try {
      if (!(await fetch(endpoint, { method: "DELETE" })).ok) throw new Error("Delete failed");
      closeDialog?.();
      notify("deleted");
      router.refresh();
    } catch {
      setStatus("failed");
      notify("failed");
    }
  }

  return (
    <ValidatedForm className="space-y-4" aria-label={label} aria-busy={status === "saving"} onSubmit={submit}>
      {children}
      <div className="flex flex-wrap gap-3">
        <button disabled={status === "saving"} className="min-h-11 rounded-lg bg-[var(--accent)] px-4 font-semibold">
          {t(status === "saving" ? "saving" : "save")}
        </button>
        {existing && <button type="button" disabled={status === "saving"} onClick={remove} className="min-h-11 px-2 text-sm font-semibold text-red-800">{deleteLabel}</button>}
      </div>
      {(status === "invalid" || status === "failed") && <p role="alert">{t(status)}</p>}
    </ValidatedForm>
  );
}
