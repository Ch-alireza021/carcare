"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";

export function ReadNotificationButton({ id }: { id: string }) {
  const t = useTranslations("notifications");
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function markRead() {
    setPending(true);
    setError(false);
    try {
      if (!(await fetch(`/api/notifications/${id}`, { method: "PATCH" })).ok) throw new Error("Could not mark notification read");
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={markRead} disabled={pending} className="min-h-11 text-sm font-semibold underline underline-offset-2">{t("markRead")}</button>
      {error && <p role="alert" className="text-sm text-red-800">{t("couldNotRead")}</p>}
    </div>
  );
}
