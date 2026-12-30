"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";

export function DocumentUpload({ endpoint }: { endpoint: string }) {
  const t = useTranslations("documents");
  const ui = useTranslations("ui");
  const router = useRouter();
  const [status, setStatus] = useState<"saving" | "saved" | "invalid" | "failed">();

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const file = new FormData(form).get("file");
    if (!(file instanceof File) || !file.size || file.size > 3 * 1024 * 1024) {
      setStatus("invalid");
      return;
    }
    setStatus("saving");
    try {
      const response = await fetch(endpoint, { method: "PUT", body: file });
      if (!response.ok) {
        setStatus(response.status === 400 ? "invalid" : "failed");
        return;
      }
      form.reset();
      setStatus("saved");
      router.refresh();
    } catch {
      setStatus("failed");
    }
  }

  return (
    <form className="space-y-2" onSubmit={upload}>
      <label className="block text-sm">{t("file")}
        <input name="file" type="file" required accept="image/png,image/jpeg,image/webp,application/pdf" className="mt-1 block max-w-full" />
      </label>
      <button disabled={status === "saving"} className="min-h-11 rounded-lg bg-slate-100 px-4 font-semibold">
        {status === "saving" ? ui("saving") : t("upload")}
      </button>
      {status === "saved" && <p role="status">{ui("saved")}</p>}
      {(status === "invalid" || status === "failed") && <p role="alert">{status === "invalid" ? t("invalidFile") : ui(status)}</p>}
    </form>
  );
}
