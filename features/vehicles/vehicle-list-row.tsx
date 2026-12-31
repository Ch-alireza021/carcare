import { ChevronRight, Gauge } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { VehicleCover } from "./vehicle-cover";

export function VehicleListRow({ vehicle, href, mileage }: {
  vehicle: { id: string; name: string; photoKey: string | null };
  href: string;
  mileage: string;
}) {
  return (
    <li>
      <Link href={href} className="grid min-h-12 grid-cols-[minmax(0,1fr)_auto_1rem] items-center gap-2 rounded-xl border border-slate-200 bg-white/70 px-2.5 py-2 hover:border-orange-300 hover:bg-orange-50/60 sm:grid-cols-[minmax(0,1fr)_auto_1.25rem] sm:gap-4">
        <span className="flex min-w-0 items-center gap-2 text-sm font-semibold">
          <span className="w-12 shrink-0 overflow-hidden rounded-lg sm:w-16"><VehicleCover {...vehicle} compact /></span>
          <bdi className="min-w-0 break-words">{vehicle.name}</bdi>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#edf1fa] px-2 py-1 text-xs font-medium text-slate-700">
          <Gauge size={15} aria-hidden="true" className="hidden sm:block" />{mileage}
        </span>
        <ChevronRight size={16} aria-hidden="true" className="rtl:rotate-180" />
      </Link>
    </li>
  );
}
