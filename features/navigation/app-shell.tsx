import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LanguageSwitch } from "./language-switch";
import { sectionPath, sections } from "./sections";
import { LogoutButton } from "@/features/auth/logout-button";

export function AppShell({ children, signedIn }: { children: ReactNode; signedIn: boolean }) {
  const nav = useTranslations("nav");
  const ui = useTranslations("ui");

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="hidden bg-[var(--graphite)] p-6 text-white lg:block">
        <Link href="/" className="text-xl font-bold text-[var(--accent)]">CarCare</Link>
        <nav aria-label={ui("menu")} className="mt-8 grid gap-1">
          {sections.map((section) => (
            <Link key={section} href={sectionPath(section)} className="rounded-lg px-3 py-2 text-sm hover:bg-white/10">
              {nav(section)}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="min-w-0">
        <header className="flex items-center justify-between gap-3 bg-[var(--graphite)] px-4 py-4 text-white sm:px-8">
          <Link href="/" className="text-lg font-bold text-[var(--accent)] lg:invisible">CarCare</Link>
          <div className="flex items-center gap-3">
            {signedIn ? <LogoutButton /> : <Link href="/login" className="text-sm">{ui("login")}</Link>}
            <LanguageSwitch />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-8 lg:pb-8">{children}</main>
      </div>

      <nav aria-label={ui("menu")} className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {sections.slice(0, 3).map((section) => (
          <Link key={section} href={sectionPath(section)} className="px-1 py-4 text-center text-sm font-medium hover:bg-orange-50">
            {nav(section)}
          </Link>
        ))}
        <Link href="/more" className="px-1 py-4 text-center text-sm font-medium hover:bg-orange-50">{ui("more")}</Link>
      </nav>
    </div>
  );
}
