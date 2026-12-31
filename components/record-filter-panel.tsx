import { ChevronDown, Search } from "lucide-react";
import type { ReactNode } from "react";

export function RecordFilterPanel({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <details className={`group/filters rounded-xl border border-slate-200 bg-slate-50 ${className}`}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 [&::-webkit-details-marker]:hidden">
        <Search size={17} aria-hidden="true" />
        <span className="flex-1">{label}</span>
        <ChevronDown size={17} aria-hidden="true" className="group-open/filters:rotate-180" />
      </summary>
      {children}
    </details>
  );
}
