import { BarChart3, Coins } from "lucide-react";
import { WorkspaceSectionTitle } from "@/components/workspace-section-title";
import { RecordFilterPanel } from "@/components/record-filter-panel";
import { SearchableRecords, type ListSearch } from "@/components/searchable-records";
import { RecordDialog } from "@/components/record-dialog";
import { getLocale, getTranslations } from "next-intl/server";
import { readPreferences } from "@/features/settings/server/preferences";
import { listVehicles } from "@/features/vehicles/server/vehicles";
import { ExpenseForm } from "./expense-form";
import { displayExpenseAmount } from "./money";
import { readExpenses } from "./server/expenses";
import { expenseCategories, type ExpenseValues } from "./validation";

export async function ExpenseBook({ userId, filters, search }: { search?: ListSearch;
  userId: string; filters: { vehicle?: string; category?: string; period?: string };
}) {
  const locale = await getLocale();
  const [t, ui, vehicles, preferences] = await Promise.all([
    getTranslations("expenses"), getTranslations("ui"), listVehicles(userId),
    readPreferences(userId, locale === "fa" ? "fa" : "en"),
  ]);
  const vehicleId = vehicles.find((vehicle) => vehicle.id === filters.vehicle)?.id;
  const category: ExpenseValues["category"] | undefined = expenseCategories.find((value) => value === filters.category);
  const period = filters.period === "year" ? "year" : "month";
  const data = await readExpenses(userId, { vehicleId, category, period });
  const selectedVehicles = vehicles.map(({ id, name }) => ({ id, name }));
  const vehicleNames = new Map(selectedVehicles.map(({ id, name }) => [id, name]));
  const currency = preferences.currencyDisplay;
  const today = new Date().toISOString().slice(0, 10);
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", calendar: preferences.calendar === "jalali" ? "persian" : "gregory", timeZone: "UTC",
  });
  const chartDate = new Intl.DateTimeFormat(locale, {
    year: "numeric", ...(period === "month" ? { month: "short" } : {}), calendar: "gregory", timeZone: "UTC",
  });
  const number = new Intl.NumberFormat(locale);
  const maximum = data.history.reduce((max, row) => {
    const amount = BigInt(row.amount ?? 0);
    return amount > max ? amount : max;
  }, BigInt(1));

  function money(rials: bigint) {
    return `${displayExpenseAmount(rials, currency, locale)} ${ui(currency)}`;
  }

  return (
    <div className="space-y-4">
      <RecordDialog action="add" label={t("add")}>
        <ExpenseForm vehicles={selectedVehicles} today={today} currency={currency} selectedVehicle={vehicleId} />
      </RecordDialog>
      <RecordFilterPanel label={t("filters")}>
        <form aria-label={t("filters")} method="get" className="grid items-end gap-3 border-t border-slate-200 p-4 sm:grid-cols-4">
          <label className="text-sm">{t("vehicleFilter")}
            <select name="vehicle" defaultValue={vehicleId ?? ""} className="mt-1 block min-h-11 w-full rounded border border-slate-400 px-2">
              <option value="">{t("allVehicles")}</option>
              {selectedVehicles.map((vehicle) => <option value={vehicle.id} key={vehicle.id}>{vehicle.name}</option>)}
            </select>
          </label>
          <label className="text-sm">{t("categoryFilter")}
            <select name="category" defaultValue={category ?? ""} className="mt-1 block min-h-11 w-full rounded border border-slate-400 px-2">
              <option value="">{t("allCategories")}</option>
              {expenseCategories.map((item) => <option key={item} value={item}>{t(item)}</option>)}
            </select>
          </label>
          <label className="text-sm">{t("period")}
            <select name="period" defaultValue={period} className="mt-1 block min-h-11 w-full rounded border border-slate-400 px-2">
              <option value="month">{t("month")}</option>
              <option value="year">{t("year")}</option>
            </select>
          </label>
          <button className="min-h-11 rounded-lg bg-slate-100 px-4 font-semibold">{t("apply")}</button>
        </form>
      </RecordFilterPanel>
      <section aria-label={t("summary")} className="space-y-3 workspace-panel p-5">
        <dl className="grid gap-3 sm:grid-cols-2">
          <div><dt className="text-sm">{t("total")}</dt><dd className="text-xl font-bold">{money(data.amount)}</dd></div>
          {vehicleId && <div>
            <dt className="text-sm">{t("perKm")}</dt>
            <dd className="text-xl font-bold">{data.perKm === null ? "—" : money(data.perKm)}</dd>
            {data.distance > 0 && <p className="text-xs text-slate-600">{t("distance", { value: number.format(data.distance) })}</p>}
          </div>}
        </dl>
        <WorkspaceSectionTitle icon={BarChart3}>{t(period === "month" ? "monthly" : "yearly")}</WorkspaceSectionTitle>
        {!data.history.length && <p className="text-sm text-slate-600">{t("noChartData")}</p>}
        <ul className="space-y-2">
          {data.history.map((row) => {
            const amount = BigInt(row.amount ?? 0);
            const day = period === "year" ? `${row.period}-01-01` : `${row.period}-01`;
            return (
              <li key={row.period} className="text-sm">
                <span>{chartDate.format(new Date(`${day}T00:00:00Z`))} · {money(amount)}</span>
                <div aria-hidden className="mt-1 h-2 rounded bg-orange-600" style={{ width: `${Number(amount * BigInt(100) / maximum)}%` }} />
              </li>
            );
          })}
        </ul>
      </section>
      <SearchableRecords records={data.records} search={search}
        day={(expense) => expense.occurredOn}
        keywords={(expense) => [t(expense.category), expense.notes, expense.amountRials.toString(), money(expense.amountRials), expense.occurredOn, date.format(new Date(`${expense.occurredOn}T00:00:00Z`)), expense.vehicleId ? vehicleNames.get(expense.vehicleId) ?? t("archivedVehicle") : t("general")]}
        empty={<p className="workspace-panel p-5">{t("empty")}</p>}>
        {(visible) => <div className="space-y-3">
          {visible.map((expense) => (
            <article className="space-y-3 workspace-panel p-5" key={expense.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <WorkspaceSectionTitle icon={Coins}>{t(expense.category)}</WorkspaceSectionTitle>
                <strong>{money(expense.amountRials)}</strong>
              </div>
              <p className="text-sm text-slate-600">
                {expense.vehicleId ? vehicleNames.get(expense.vehicleId) ?? t("archivedVehicle") : t("general")}
                {" · "}<time dateTime={expense.occurredOn}>{date.format(new Date(`${expense.occurredOn}T00:00:00Z`))}</time>
              </p>
              {expense.notes && <p className="whitespace-pre-wrap break-words text-sm">{expense.notes}</p>}
              <RecordDialog action="edit" label={t("edit")}>
                <ExpenseForm vehicles={selectedVehicles} today={today} currency={currency} expense={{
                  ...expense, amountRials: expense.amountRials.toString(), notes: expense.notes ?? "",
                }} />
              </RecordDialog>
            </article>
          ))}
        </div>}
      </SearchableRecords>
    </div>
  );
}
