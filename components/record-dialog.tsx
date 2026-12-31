"use client";

import { Pencil, Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { createContext, useCallback, useContext, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";

const CloseRecordDialog = createContext<(() => void) | null>(null);

export function useCloseRecordDialog() {
  return useContext(CloseRecordDialog);
}

export function RecordDialog({ label, action, children }: {
  label: string;
  action: "add" | "edit";
  children: ReactNode;
}) {
  const t = useTranslations("ui");
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => dialog.current?.close(), []);
  const Icon = action === "add" ? Plus : Pencil;

  useLayoutEffect(() => {
    if (!open || !dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    closeButton.current?.focus({ preventScroll: true });
  }, [open]);

  function isSaving() {
    return Boolean(dialog.current?.querySelector('form[aria-busy="true"]'));
  }

  return (
    <div className="w-fit max-w-full">
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog"
        className={`inline-flex min-h-11 max-w-full items-center gap-2 rounded-xl px-4 text-start text-sm font-semibold ${action === "add"
          ? "bg-[var(--accent)] text-slate-950 hover:bg-orange-400"
          : "border border-slate-200 bg-white text-slate-800 hover:border-orange-300 hover:bg-orange-50"}`}>
        <Icon size={17} aria-hidden="true" className="shrink-0" />
        {label}
      </button>
      <dialog ref={dialog} data-record-dialog aria-labelledby={id}
        onCancel={(event) => { if (isSaving()) event.preventDefault(); }}
        onClose={() => setOpen(false)}
        className="fixed inset-0 m-auto max-h-none w-[calc(100%_-_1rem)] max-w-2xl overflow-visible rounded-2xl bg-transparent text-slate-950 backdrop:bg-slate-950/[0.45] sm:w-[calc(100%_-_2rem)]">
        {open && (
          <div className="max-h-[calc(100dvh_-_1rem)] overflow-y-auto overscroll-contain rounded-2xl bg-white shadow-xl sm:max-h-[calc(100dvh_-_2rem)]">
            <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2 sm:px-6">
              <h2 id={id} className="break-words text-lg font-bold">{label}</h2>
              <button ref={closeButton} type="button" aria-label={t("cancelVehicleEdit")}
                onClick={() => { if (!isSaving()) close(); }}
                className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-700 hover:bg-slate-100">
                <X size={20} aria-hidden="true" />
              </button>
            </header>
            <div className="p-4 sm:p-6">
              <CloseRecordDialog.Provider value={close}>{children}</CloseRecordDialog.Provider>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
