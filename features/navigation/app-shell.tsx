"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { CarFront, Ellipsis, LogIn, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LogoutButton } from "@/features/auth/logout-button";
import { LanguageSwitch } from "./language-switch";
import { WorkspaceLink, WorkspaceLinks } from "./workspace-links";
import { useSidebarPreference } from "./sidebar-preference";
import { siteName } from "./site-name";

const iconButton = "size-11 shrink-0 items-center justify-center rounded-xl border border-white/20 text-slate-100 transition-colors hover:bg-white/10 focus-visible:outline-[var(--accent)] motion-reduce:transition-none";

function Brand({ compact, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const name = siteName(useLocale());
  return (
    <Link href="/" onClick={onNavigate} aria-label={name}
      className="inline-flex min-w-0 items-center gap-2.5 rounded-xl font-bold tracking-tight">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--accent)] text-slate-950">
        <CarFront aria-hidden="true" size={23} strokeWidth={2.2} />
      </span>
      {!compact && <span className="truncate text-lg">{name}</span>}
    </Link>
  );
}

export function AppShell({ children, signedIn, demo }: { children: ReactNode; signedIn: boolean; demo: boolean }) {
  const ui = useTranslations("ui");
  const name = siteName(useLocale());
  const t = useTranslations("shell");
  const landing = useTranslations("landing");
  const { collapsed, toggle } = useSidebarPreference();
  const dialog = useRef<HTMLDialogElement>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  function openDrawer() {
    if (!dialog.current || dialog.current.open) return;
    dialog.current.showModal();
    setDrawerOpen(true);
  }

  function closeDrawer() {
    dialog.current?.close();
    setDrawerOpen(false);
  }

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) dialog.current?.close();
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <div className={`min-h-dvh md:grid ${signedIn ? "workspace-backdrop" : ""} ${collapsed ? "md:grid-cols-[4.75rem_minmax(0,1fr)]" : "md:grid-cols-[12.5rem_minmax(0,1fr)] lg:grid-cols-[13.5rem_minmax(0,1fr)]"}`}>
      <a href="#workspace-main" className="sr-only z-50 rounded-lg bg-white p-3 font-semibold focus:not-sr-only focus:fixed focus:start-3 focus:top-3">
        {t("skip")}
      </a>
      <aside className="sticky top-0 hidden h-dvh flex-col self-start overflow-hidden border-e border-white/10 bg-[var(--graphite)] text-white md:flex">
        <div className={`flex min-h-16 items-center border-b border-white/10 ${collapsed ? "justify-center" : "px-5"}`}>
          <Brand compact />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2.5 py-4">
          <WorkspaceLinks id="desktop-navigation" collapsed={collapsed} />
        </div>
      </aside>

      <div className="min-w-0">
        <header className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-b border-white/10 bg-[var(--graphite)] px-3 py-2 text-white sm:px-6 lg:px-8">
          <div className="flex items-center justify-self-start">
            <button type="button" className={`${iconButton} inline-flex md:hidden`} aria-label={t("openMenu")}
              aria-expanded={drawerOpen} aria-controls="mobile-navigation" onClick={openDrawer}>
              <Menu aria-hidden="true" size={21} />
            </button>
            <button type="button" className={`${iconButton} hidden md:inline-flex`} onClick={toggle}
              title={t(collapsed ? "expandSidebar" : "collapseSidebar")}
              aria-label={t(collapsed ? "expandSidebar" : "collapseSidebar")}
              aria-expanded={!collapsed} aria-controls="desktop-navigation">
              {collapsed ? <PanelLeftOpen aria-hidden="true" size={20} className="rtl:scale-x-[-1]" />
                : <PanelLeftClose aria-hidden="true" size={20} className="rtl:scale-x-[-1]" />}
            </button>
          </div>
          <Link href="/" className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-lg px-1 text-center text-xl font-bold focus-visible:outline-[var(--accent)] sm:text-2xl">
            <CarFront aria-hidden="true" size={23} className="hidden text-[var(--accent)] sm:block" />
            {name}
          </Link>
          <div className="flex items-center justify-self-end gap-1 sm:gap-2">
            <LanguageSwitch />
            {signedIn ? <LogoutButton /> : (
              <Link href="/login" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-2 text-sm font-semibold text-slate-950 focus-visible:outline-[var(--accent)] sm:px-3">
                <LogIn aria-hidden="true" size={17} className="rtl:scale-x-[-1]" />
                <span className="sr-only sm:not-sr-only">{ui("login")}</span>
              </Link>
            )}
          </div>
        </header>
        <main id="workspace-main" tabIndex={-1} className="mx-auto max-w-7xl px-4 py-6 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 md:pb-8 lg:px-8">
          {demo && <p className="mb-4 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm leading-6 text-slate-900">{landing("demoNotice")}</p>}
          {children}
        </main>
      </div>

      <nav aria-label={ui("menu")} className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 gap-1 border-t border-slate-200 bg-white px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:hidden">
        {(["dashboard", "vehicles", "repairs"] as const).map((section) => <WorkspaceLink key={section} section={section} compact />)}
        <button type="button" onClick={openDrawer} aria-expanded={drawerOpen} aria-controls="mobile-navigation"
          className="flex min-h-[3.5rem] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50">
          <Ellipsis aria-hidden="true" size={20} />{ui("more")}
        </button>
      </nav>

      <dialog ref={dialog} id="mobile-navigation" aria-label={ui("entireMenu")} onClose={() => setDrawerOpen(false)}
        onClick={(event) => { if (event.target === event.currentTarget) closeDrawer(); }}
        className="start-0 end-auto m-0 h-dvh max-h-none w-[min(19rem,88vw)] max-w-none overflow-hidden border-0 bg-[var(--graphite)] p-0 text-white backdrop:bg-slate-950/60">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
            <Brand onNavigate={closeDrawer} />
            <button type="button" aria-label={t("closeMenu")} onClick={closeDrawer}
              className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-200 hover:bg-white/10">
              <X aria-hidden="true" size={22} />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <WorkspaceLinks onNavigate={closeDrawer} />
          </div>
        </div>
      </dialog>
    </div>
  );
}
