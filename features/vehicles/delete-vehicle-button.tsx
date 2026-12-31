"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useActionToast } from "@/components/action-toast";
import { useRouter } from "@/i18n/navigation";

export function DeleteVehicleButton({ id }: { id: string }) {
  const t = useTranslations("ui");
  const router = useRouter();
  const notify = useActionToast();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function remove() {
    if (!window.confirm(t("confirmDelete"))) return;
    setPending(true);
    notify("saving");
    setFailed(false);
    try {
      const response = await fetch(`/api/vehicles/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Delete failed");
      notify("deleted");
      router.replace("/vehicles");
      router.refresh();
    } catch {
      setFailed(true);
      notify("failed");
      setPending(false);
    }
  }

  return (
    <div>
      <button onClick={remove} disabled={pending} className="min-h-11 px-2 text-sm font-semibold text-red-800">{t("deleteVehicle")}</button>
      {failed && <p role="alert">{t("failed")}</p>}
    </div>
  );
}
