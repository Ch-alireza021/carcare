import { CalendarDays, CheckCircle2, Coins, RefreshCw, TrendingUp, Wrench } from "lucide-react";
import { SearchableRecords, type ListSearch } from "@/components/searchable-records";
import { RecordDialog } from "@/components/record-dialog";
import { WorkspaceMetrics } from "@/components/workspace-metrics";
import { getLocale, getTranslations } from "next-intl/server";
import { displayExpenseAmount } from "@/features/expenses/money";
import { RepairForm } from "./repair-form";
import { listRepairs } from "./server/repairs";
import { readPreferences } from "@/features/settings/server/preferences";
import { photoStorageEnabled } from "@/features/vehicles/server/photo";
import { listRepairAttachments } from "./server/attachments";
import { RepairAttachmentForm } from "./attachment-form";
import { repairStatuses } from "./validation";

const statusStyles = {
  new: "border-e-slate-400 [&_[data-status]]:bg-slate-100 [&_[data-status]]:text-slate-800",
  in_progress: "border-e-blue-500 [&_[data-status]]:bg-blue-100 [&_[data-status]]:text-blue-900",
  waiting_for_parts: "border-e-amber-500 [&_[data-status]]:bg-amber-100 [&_[data-status]]:text-amber-900",
  completed: "border-e-emerald-500 [&_[data-status]]:bg-emerald-100 [&_[data-status]]:text-emerald-900",
  cancelled: "border-e-rose-400 [&_[data-status]]:bg-rose-100 [&_[data-status]]:text-rose-900",
};
const metadataStyle = "inline-flex min-w-0 items-center gap-1.5 rounded-lg bg-[#edf1fa] px-2.5 py-1.5 text-xs font-semibold text-slate-800 sm:text-sm";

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
  const today = new Date().toISOString().slice(0, 10);
  const currency = preferences.currencyDisplay;
  const displayCost = (amount: bigint) => `${displayExpenseAmount(amount, currency, locale)} ${ui(currency)}`;
  const amounts = records.flatMap(({ amountRials }) => amountRials === null ? [] : [amountRials]);
  const total = amounts.reduce((sum, amount) => sum + amount, BigInt(0));
  const completed = records.filter(({ status }) => status === "completed").length;
  const inProgress = records.filter(({ status }) => status === "in_progress" || status === "waiting_for_parts").length;

  return (
    <section className="space-y-4">
      <WorkspaceMetrics metrics={[
        { label: t("averageCost"), value: amounts.length ? displayCost(total / BigInt(amounts.length)) : "—", icon: TrendingUp, tone: "orange" },
        { label: t("totalCost"), value: displayCost(total), icon: Coins, tone: "green" },
        { label: t("activeCount"), value: number.format(inProgress), icon: RefreshCw, tone: "blue" },
        { label: t("completedCount"), value: number.format(completed), icon: CheckCircle2, tone: "violet" },
      ]} />
      <SearchableRecords records={records} search={search}
        toolbar={{ searchLabel: t("search"), action: (
          <RecordDialog action="add" label={t("add")}>
            <RepairForm vehicleId={vehicleId} today={today} />
          </RecordDialog>
        ) }}
        day={(repair) => repair.openedOn}
        category={{ label: t("status"), options: repairStatuses.map((value) => ({ value, label: t(value) })),
          values: (repair) => [repair.status] }}
        keywords={(repair) => [repair.title, repair.description, t(repair.status), repair.openedOn, date.format(new Date(`${repair.openedOn}T00:00:00Z`)), repair.amountRials?.toString(), repair.amountRials !== null ? displayCost(repair.amountRials) : null]}
        empty={<p className="workspace-panel p-5">{t("empty")}</p>}>
        {(visible) => <div className="space-y-3">
          {visible.map((repair) => (
            <article className={`workspace-panel space-y-3 border-e-4 p-4 sm:p-5 ${statusStyles[repair.status]}`} key={repair.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-800 sm:size-12">
                    <Wrench size={22} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="break-words text-base font-extrabold text-slate-950 sm:text-lg"><bdi>{repair.title}</bdi></h2>
                    {repair.description && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-600">{repair.description}</p>}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <time className={metadataStyle} dateTime={repair.openedOn}><CalendarDays size={16} aria-hidden="true" className="shrink-0" />
                    {date.format(new Date(`${repair.openedOn}T00:00:00Z`))}
                  </time>
                  {repair.amountRials !== null && <span className={metadataStyle}><Coins size={16} aria-hidden="true" className="shrink-0" /><bdi>{displayCost(repair.amountRials)}</bdi></span>}
                  <span data-status className="rounded-full px-3 py-1.5 text-xs font-bold">{t(repair.status)}</span>
                </div>
              </div>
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
