import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { vehicleSectionPath, vehicleSections, type VehicleSection } from "./sections";

export async function ProfileNavigation({ id, active }: { id: string; active: VehicleSection }) {
  const t = await getTranslations("ui");
  const nav = await getTranslations("nav");
  return (
    <nav aria-label={t("vehicleProfile")} className="rounded-xl border border-slate-200 bg-white p-2">
      <ul className="flex flex-wrap gap-1">
        {vehicleSections.map((section) => (
          <li key={section}>
            <Link href={vehicleSectionPath(id, section)} aria-current={section === active ? "page" : undefined}
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium hover:bg-orange-50 aria-[current=page]:bg-[var(--accent)] aria-[current=page]:text-slate-950">
              {section === "overview" ? t("overview") : section === "odometer" ? t("mileageHistory") : nav(section)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
