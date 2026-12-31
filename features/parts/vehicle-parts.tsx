import { Package } from "lucide-react";
import { WorkspaceSectionTitle } from "@/components/workspace-section-title";
import { SearchableRecords, type ListSearch } from "@/components/searchable-records";
import { RecordDialog } from "@/components/record-dialog";
import { getLocale, getTranslations } from "next-intl/server";
import { readPreferences } from "@/features/settings/server/preferences";
import { listRepairs } from "@/features/repairs/server/repairs";
import { PartForm } from "./part-form";
import { readVehicleParts } from "./server/parts";

export async function VehicleParts({ userId, vehicleId, mileage, search }: { search?: ListSearch; userId: string; vehicleId: string; mileage: number }) {
  const locale = await getLocale();
  const [t, records, repairs, preferences] = await Promise.all([
    getTranslations("parts"), readVehicleParts(userId, vehicleId), listRepairs(userId, vehicleId),
    readPreferences(userId, locale === "fa" ? "fa" : "en"),
  ]);
  const repairOptions = repairs.map(({ id, title }) => ({ id, title }));
  const today = new Date().toISOString().slice(0, 10);
  const number = new Intl.NumberFormat(locale);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", calendar: preferences.calendar === "jalali" ? "persian" : "gregory", timeZone: "UTC",
  });

  return (
    <section className="space-y-4">
      <RecordDialog action="add" label={t("add")}>
        <PartForm vehicleId={vehicleId} repairs={repairOptions} />
      </RecordDialog>
      <SearchableRecords records={records} search={search}
        day={(part) => part.installedOn ?? part.replacementOn}
        keywords={(part) => [part.name, part.brand, part.partNumber, part.repairTitle, part.notes, part.installedOn, part.replacementOn, part.replacementMileage]}
        empty={<p className="workspace-panel p-5">{t("empty")}</p>}>
        {(visible) => <div className="space-y-3">
          {visible.map((part) => {
            const overdue = (part.replacementOn !== null && part.replacementOn < today) ||
              (part.replacementMileage !== null && part.replacementMileage < mileage);
            return (
              <article className="space-y-3 workspace-panel p-5" key={part.id}>
                <WorkspaceSectionTitle icon={Package}>{part.name}</WorkspaceSectionTitle>
                <p className="text-sm text-slate-700">{[part.brand, part.partNumber, part.repairTitle].filter(Boolean).join(" · ")}</p>
                {part.replacementOn && <p className="text-sm">{t("dueOn", { date: date.format(new Date(`${part.replacementOn}T00:00:00Z`)) })}</p>}
                {part.replacementMileage !== null && <p className="text-sm">{t("dueMileage", { mileage: number.format(part.replacementMileage) })}</p>}
                {overdue && <p className="text-sm font-semibold text-red-800">{t("overdue")}</p>}
                <RecordDialog action="edit" label={t("edit")}>
                  <PartForm vehicleId={vehicleId} repairs={repairOptions} part={{
                    ...part, brand: part.brand ?? "", notes: part.notes ?? "", partNumber: part.partNumber ?? "",
                  }} />
                </RecordDialog>
              </article>
            );
          })}
        </div>}
      </SearchableRecords>
    </section>
  );
}
