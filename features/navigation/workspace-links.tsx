"use client";

import {
  Bell, CalendarDays, CarFront, ChartNoAxesCombined, CircleDollarSign, FileText,
  LayoutDashboard, MapPinned, Package, Settings2, UsersRound, Wrench,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { sectionPath, type Section } from "./sections";

const icons = {
  dashboard: LayoutDashboard, vehicles: CarFront, repairs: Wrench, maintenance: CalendarDays,
  mechanics: UsersRound, map: MapPinned, parts: Package, documents: FileText,
  expenses: CircleDollarSign, reports: ChartNoAxesCombined, notifications: Bell, settings: Settings2,
};

const groups = [
  { label: "garage", sections: ["dashboard", "vehicles", "repairs", "maintenance", "parts", "documents"] },
  { label: "services", sections: ["mechanics", "map"] },
  { label: "management", sections: ["expenses", "reports", "notifications", "settings"] },
] as const;

export function WorkspaceLink({ section, collapsed, compact, onNavigate }: {
  section: Section; collapsed?: boolean; compact?: boolean; onNavigate?: () => void;
}) {
  const nav = useTranslations("nav");
  const pathname = usePathname();
  const href = sectionPath(section);
  const current = pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  const label = nav(section);
  const Icon = icons[section];

  return (
    <Link href={href} onClick={onNavigate} aria-current={current ? "page" : undefined}
      title={collapsed ? label : undefined}
      className={compact
        ? "flex min-h-[3.5rem] min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-center text-[11px] font-medium text-slate-600 aria-[current=page]:bg-orange-50 aria-[current=page]:font-bold aria-[current=page]:text-orange-900"
        : `flex min-h-11 items-center gap-3 rounded-xl border border-transparent text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-[var(--accent)] aria-[current=page]:border-orange-400/30 aria-[current=page]:bg-orange-400/10 aria-[current=page]:font-bold aria-[current=page]:text-[var(--accent)] motion-reduce:transition-none ${collapsed ? "justify-center px-1" : "px-3"}`}>
      <Icon aria-hidden="true" size={compact ? 20 : 19} className="shrink-0" />
      <span className={collapsed ? "sr-only" : undefined}>{label}</span>
    </Link>
  );
}

export function WorkspaceLinks({ id, collapsed, onNavigate }: {
  id?: string; collapsed?: boolean; onNavigate?: () => void;
}) {
  const ui = useTranslations("ui");
  const t = useTranslations("shell");

  return (
    <nav id={id} aria-label={ui("menu")} className="space-y-4">
      {groups.map((group) => (
        <div key={group.label}>
          <p className={collapsed ? "sr-only" : "mb-1.5 px-3 text-xs font-semibold text-slate-400"}>
            {t(group.label)}
          </p>
          <ul className="grid gap-1">
            {group.sections.map((section) => (
              <li key={section}><WorkspaceLink section={section} collapsed={collapsed} onNavigate={onNavigate} /></li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}
