"use client";

import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const tones = {
  success: { icon: CircleCheck, style: "border-emerald-300 bg-emerald-100 text-emerald-950" },
  error: { icon: CircleAlert, style: "border-red-300 bg-red-100 text-red-950" },
  info: { icon: Info, style: "border-blue-300 bg-blue-100 text-blue-950" },
} as const;
const actions = { saved: "success", deleted: "success", failed: "error", saving: "info" } as const;
type Action = keyof typeof actions;
type Notify = (action: Action, message?: string) => void;
const ActionToastContext = createContext<Notify | null>(null);

export function useActionToast() {
  const notify = useContext(ActionToastContext);
  if (!notify) throw new Error("Missing ActionToastProvider");
  return notify;
}

export function ActionToastProvider({ children }: { children: ReactNode }) {
  const t = useTranslations("ui");
  const [toast, setToast] = useState<{ action: Action; message?: string; target: HTMLDialogElement | null } | null>(null);
  const notify = useCallback<Notify>((action, message) => {
    const target = document.querySelector<HTMLDialogElement>("dialog[data-record-dialog][open]");
    setToast({ action, message, target });
  }, []);
  const tone = toast ? actions[toast.action] : null;
  const theme = tone ? tones[tone] : null;
  const Icon = theme?.icon;

  useEffect(() => {
    if (!toast) return;
    const dismiss = () => setToast((current) => current === toast ? null : current);
    const timer = window.setTimeout(dismiss, 6000);
    toast.target?.addEventListener("close", dismiss);
    return () => {
      window.clearTimeout(timer);
      toast.target?.removeEventListener("close", dismiss);
    };
  }, [toast]);

  const notice = (
      <div data-tone={tone ?? undefined} className={theme ? `pointer-events-none fixed inset-x-4 top-[max(1rem,env(safe-area-inset-top))] z-[100] mx-auto flex max-w-sm items-center gap-3 rounded-2xl border py-1 ps-4 pe-1 shadow-xl ${theme.style}` : "sr-only"}>
        {Icon && <Icon size={21} aria-hidden="true" className="shrink-0" />}
        <p role="status" data-testid={toast ? "action-toast" : undefined} className="min-w-0 flex-1 text-sm font-semibold">
          {toast ? toast.message ?? t(toast.action) : ""}
        </p>
        {toast && <button type="button" onClick={() => setToast(null)} aria-label={t("dismissNotification")}
          className="pointer-events-auto grid size-11 shrink-0 place-items-center rounded-xl hover:bg-black/5">
          <X size={18} aria-hidden="true" />
        </button>}
      </div>
  );

  return (
    <ActionToastContext.Provider value={notify}>
      {children}
      {toast?.target?.open ? createPortal(notice, toast.target) : notice}
    </ActionToastContext.Provider>
  );
}
