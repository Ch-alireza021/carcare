"use client";

import { ValidatedField, ValidatedForm } from "@/components/validated-form";
import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useActionToast } from "@/components/action-toast";
import { useRouter } from "@/i18n/navigation";

export function DocumentUpload({ endpoint }: { endpoint: string }) {
  const t = useTranslations("documents");
  const ui = useTranslations("ui");
  const router = useRouter();
  const notify = useActionToast();
  const [status, setStatus] = useState<"saving" | "invalid" | "failed">();

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get("file");
    if (!(file instanceof File) || !file.size || file.size > 3 * 1024 * 1024) {
      setStatus("invalid");
      return;
    }
    setStatus("saving");
    notify("saving");
    try {
      const response = await fetch(endpoint, { method: "PUT", body: file });
      if (!response.ok) {
        setStatus(response.status === 400 ? "invalid" : "failed");
        notify("failed", response.status === 400 ? t("invalidFile") : ui("failed"));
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

  return (
    <ValidatedForm className="space-y-2" onSubmit={upload}>
      <label className="block text-sm">{t("file")}
        <ValidatedField>
          <input name="file" type="file" required accept="image/png,image/jpeg,image/webp,application/pdf" className="mt-1 block max-w-full" />
        </ValidatedField>
      </label>
      <button disabled={status === "saving"} className="min-h-11 rounded-lg bg-slate-100 px-4 font-semibold">
        {status === "saving" ? ui("saving") : t("upload")}
      </button>
      {(status === "invalid" || status === "failed") && <p role="alert">{status === "invalid" ? t("invalidFile") : ui(status)}</p>}
    </ValidatedForm>
  );
}
