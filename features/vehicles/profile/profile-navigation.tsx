import { getTranslations } from "next-intl/server";
import { CalendarDays, FileText, Gauge, House, Package, Wrench } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { vehicleSectionPath, vehicleSections, type VehicleSection } from "./sections";

const icons = { overview: House, odometer: Gauge, repairs: Wrench, maintenance: CalendarDays, parts: Package, documents: FileText };

export async function ProfileNavigation({ id, active }: { id: string; active: VehicleSection }) {
  const t = await getTranslations("ui");
  const nav = await getTranslations("nav");
  return (
    <nav aria-label={t("vehicleProfile")} className="workspace-panel relative mx-2 -mt-7 p-1.5 sm:mx-4 sm:p-2">
      <ul className="grid grid-cols-2 gap-1 min-[390px]:grid-cols-3 lg:grid-cols-6">
        {vehicleSections.map((section) => {
          const Icon = icons[section];
          return (
            <li key={section}>
              <Link href={vehicleSectionPath(id, section)} aria-current={section === active ? "page" : undefined}
                className="flex h-full min-h-11 items-center justify-center gap-1.5 rounded-xl px-1.5 py-1 text-center text-xs font-bold text-slate-800 hover:bg-orange-50 aria-[current=page]:bg-gradient-to-bl aria-[current=page]:from-[#ff8734] aria-[current=page]:to-[#f36a0b] aria-[current=page]:text-slate-950 sm:text-sm">
                <Icon size={19} aria-hidden="true" className="shrink-0" />
                {section === "overview" ? t("overview") : section === "odometer" ? t("mileageHistory") : nav(section)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
