"use client";

import { ValidatedField, ValidatedForm } from "@/components/validated-form";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useActionToast } from "@/components/action-toast";
import { useRouter } from "@/i18n/navigation";
import { repairAttachmentKinds } from "./attachment-kinds";

export function RepairAttachmentForm({ path }: { path: string }) {
  const t = useTranslations("repairs");
  const ui = useTranslations("ui");
  const router = useRouter();
  const notify = useActionToast();
  const [feedback, setFeedback] = useState<"saving" | "invalid" | "failed">();
  const [kind, setKind] = useState<string>("before");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get("attachment");
    if (!(file instanceof File) || !file.size || file.size > 3 * 1024 * 1024) {
      setFeedback("invalid");
      return;
    }
    setFeedback("saving");
    notify("saving");
    try {
      const response = await fetch(`${path}?kind=${kind}`, { method: "POST", body: file });
      if (!response.ok) {
        setFeedback(response.status === 400 ? "invalid" : "failed");
        notify("failed", ui(response.status === 400 ? "invalid" : "failed"));
        return;
      }
      form.reset();
      setFeedback(undefined);
      notify("saved");
      router.refresh();
    } catch {
      setFeedback("failed");
      notify("failed");
    }
  }

  return (
    <ValidatedForm className="space-y-2" onSubmit={submit}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">{t("attachmentKind")}
          <select className="mt-1 block min-h-11 w-full rounded border border-slate-400 px-2" value={kind} onChange={(event) => setKind(event.target.value)}>
            {repairAttachmentKinds.map((value) => <option key={value} value={value}>{t(value)}</option>)}
          </select>
        </label>
        <label className="text-sm">{t("attachment")}
          <ValidatedField>
            <input className="mt-2 block max-w-full" type="file" name="attachment" required
              accept={kind === "invoice" ? "image/png,image/jpeg,image/webp,application/pdf" : "image/png,image/jpeg,image/webp"} />
          </ValidatedField>
        </label>
      </div>
      <button disabled={feedback === "saving"} className="min-h-11 rounded-lg bg-slate-100 px-4 font-semibold">
        {feedback === "saving" ? ui("saving") : t("upload")}
      </button>
      {(feedback === "failed" || feedback === "invalid") && <p role="alert">{ui(feedback)}</p>}
    </ValidatedForm>
  );
}
