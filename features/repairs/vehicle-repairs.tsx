import { SearchableRecords, type ListSearch } from "@/components/searchable-records";
import { RecordDialog } from "@/components/record-dialog";
import { getLocale, getTranslations } from "next-intl/server";
import { RepairForm } from "./repair-form";
import { listRepairs } from "./server/repairs";
import { readPreferences } from "@/features/settings/server/preferences";
import { photoStorageEnabled } from "@/features/vehicles/server/photo";
import { listRepairAttachments } from "./server/attachments";
import { RepairAttachmentForm } from "./attachment-form";
import { repairStatuses } from "./validation";

export async function VehicleRepairs({ userId, vehicleId, allowFiles, search }: { search?: ListSearch; userId: string; vehicleId: string; allowFiles: boolean }) {
  const locale = await getLocale();
  const [t, records, preferences] = await Promise.all([
    getTranslations("repairs"),
    listRepairs(userId, vehicleId),
    readPreferences(userId, locale === "en" ? "en" : "fa"),
  ]);
  const ui = await getTranslations("ui");
  const filesEnabled = allowFiles && photoStorageEnabled();
  const files = filesEnabled ? await listRepairAttachments(userId, vehicleId) : [];
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", calendar: preferences.calendar === "jalali" ? "persian" : "gregory", timeZone: "UTC",
  });
  const number = new Intl.NumberFormat(locale);
  const decimal = number.formatToParts(0.1).find((part) => part.type === "decimal")?.value ?? ".";
  const today = new Date().toISOString().slice(0, 10);
  const toman = preferences.currencyDisplay === "toman";
  const ten = BigInt(10);

  function displayCost(amount: bigint) {
    if (!toman) return `${number.format(amount)} ${ui("rial")}`;
    const remainder = amount % ten;
    return `${number.format(amount / ten)}${remainder ? decimal + number.format(remainder) : ""} ${ui("toman")}`;
  }

  return (
    <section className="space-y-4">
      <RecordDialog action="add" label={t("add")}>
        <RepairForm vehicleId={vehicleId} today={today} />
      </RecordDialog>
      <SearchableRecords records={records} search={search}
        day={(repair) => repair.openedOn}
        category={{ label: t("status"), options: repairStatuses.map((value) => ({ value, label: t(value) })),
          values: (repair) => [repair.status] }}
        keywords={(repair) => [repair.title, repair.description, t(repair.status), repair.openedOn, date.format(new Date(`${repair.openedOn}T00:00:00Z`)), repair.amountRials?.toString(), repair.amountRials !== null ? displayCost(repair.amountRials) : null]}
        empty={<p className="rounded-xl bg-white p-5">{t("empty")}</p>}>
        {(visible) => <div className="space-y-3">
          {visible.map((repair) => (
            <article className="space-y-3 rounded-xl bg-white p-5" key={repair.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-bold">{repair.title}</h2>
                <span className="rounded-lg bg-slate-100 px-2 py-1 text-sm">{t(repair.status)}</span>
              </div>
              <p className="text-sm text-slate-600">
                <time dateTime={repair.openedOn}>{date.format(new Date(`${repair.openedOn}T00:00:00Z`))}</time>
                {repair.amountRials !== null && <> · {displayCost(repair.amountRials)}</>}
              </p>
              {repair.description && <p className="whitespace-pre-wrap break-words text-sm">{repair.description}</p>}
              <RecordDialog action="edit" label={t("edit")}>
                  <RepairForm key={JSON.stringify([repair.title, repair.status, repair.openedOn, repair.completedOn, repair.description, repair.amountRials?.toString()])}
                    vehicleId={vehicleId} today={today} repair={{ ...repair, description: repair.description ?? "", amountRials: repair.amountRials?.toString() ?? null }} />
              </RecordDialog>
              {filesEnabled && (
                <div className="space-y-3">
                  <RepairAttachmentForm path={`/api/vehicles/${vehicleId}/repairs/${repair.id}/attachments`} />
                  <ul className="space-y-2 text-sm">
                    {files.filter((file) => file.repairId === repair.id).map((file) => (
                      <li key={file.id}>
                        <a className="underline" href={`/api/vehicles/${vehicleId}/repairs/${repair.id}/attachments?file=${file.id}`}>
                          {file.kind === "before" || file.kind === "after" || file.kind === "invoice" ? t(file.kind) : file.fileName}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          ))}
        </div>}
      </SearchableRecords>
    </section>
  );
}
