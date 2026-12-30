"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";

export function DeleteVehicleButton({ id }: { id: string }) {
  const t = useTranslations("ui");
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function remove() {
    if (!window.confirm(t("confirmDelete"))) return;
    setPending(true);
    setFailed(false);
    try {
      const response = await fetch(`/api/vehicles/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Delete failed");
      router.replace("/vehicles");
      router.refresh();
    } catch {
      setFailed(true);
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
