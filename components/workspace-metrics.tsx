import type { LucideIcon } from "lucide-react";

const tones = {
  blue: { card: "from-[#f2f8ff] to-[#dcecff]", icon: "bg-blue-100 text-blue-800" },
  orange: { card: "from-[#fff8f2] to-[#ffeadb]", icon: "bg-orange-100 text-orange-800" },
  violet: { card: "from-[#f8f5ff] to-[#e9e3ff]", icon: "bg-violet-100 text-violet-800" },
  green: { card: "from-[#f3fff9] to-[#ddf6eb]", icon: "bg-emerald-100 text-emerald-800" },
};

export type WorkspaceMetric = {
  label: string;
  value: string;
  icon: LucideIcon;
  tone: keyof typeof tones;
};

export function WorkspaceMetrics({ metrics }: { metrics: WorkspaceMetric[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {metrics.map(({ label, value, icon: Icon, tone }) => (
        <div key={label} className={`workspace-metric flex min-w-0 items-center gap-2.5 bg-gradient-to-br p-3 sm:gap-3 sm:p-4 ${tones[tone].card}`}>
          <span className={`grid size-9 shrink-0 place-items-center rounded-xl sm:size-11 ${tones[tone].icon}`}>
            <Icon size={22} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <dt className="text-xs font-semibold text-slate-700 sm:text-sm">{label}</dt>
            <dd className="mt-0.5 break-words text-base font-extrabold tabular-nums text-slate-950 sm:text-xl"><bdi>{value}</bdi></dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
