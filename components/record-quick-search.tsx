import { Search } from "lucide-react";

export function RecordQuickSearch({ name = "q", value, label, params, className = "" }: {
  name?: string; value: string; label: string; params: URLSearchParams; className?: string;
}) {
  return (
    <form method="get" role="search" className={`flex min-w-0 items-center rounded-xl border border-slate-300 bg-white/70 focus-within:ring-2 focus-within:ring-orange-400 ${className}`}>
      {[...params].map(([key, entry], index) => key === name ? null : <input key={index} type="hidden" name={key} value={entry} />)}
      <input key={value} type="search" name={name} maxLength={100} defaultValue={value} dir="auto"
        aria-label={label} placeholder={label} className="min-h-11 w-full min-w-0 rounded-xl bg-transparent px-3 text-sm focus-visible:outline-none" />
      <button type="submit" aria-label={label} className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-700 hover:bg-orange-50">
        <Search size={19} aria-hidden="true" />
      </button>
    </form>
  );
}
