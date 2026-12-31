"use client";

import { ValidatedField } from "@/components/validated-form";
import { useTranslations } from "next-intl";
import { RecordEditor, recordInputClass as input } from "@/components/record-editor";
import { DateField } from "@/components/date-field";
import { expenseInputAmount, parseExpenseAmount, type CurrencyDisplay } from "./money";
import { expenseCategories, expenseSchema, type ExpenseValues } from "./validation";

export function ExpenseForm({ vehicles, today, currency, selectedVehicle, expense }: {
  vehicles: { id: string; name: string }[];
  today: string;
  currency: CurrencyDisplay;
  selectedVehicle?: string;
  expense?: ExpenseValues & { id: string };
}) {
  const t = useTranslations("expenses");
  const ui = useTranslations("ui");
  const initialVehicle = expense ? expense.vehicleId ?? "" : selectedVehicle ?? "";
  const vehicleOptions = vehicles.some((vehicle) => vehicle.id === initialVehicle) ? initialVehicle : "";

  return (
    <RecordEditor endpoint={`/api/expenses${expense ? `/${expense.id}` : ""}`} existing={!!expense}
      label={t(expense ? "edit" : "add")} deleteLabel={t("delete")} confirmation={t("confirmDelete")}
      payload={(data) => {
        const amountRials = parseExpenseAmount(String(data.get("amount") ?? ""), currency);
        const result = expenseSchema.safeParse({ ...Object.fromEntries(data), vehicleId: data.get("vehicleId") || null, amountRials });
        return result.success ? result.data : null;
      }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">{t("vehicle")}
          <select name="vehicleId" defaultValue={vehicleOptions} className={input}>
            <option value="">{t("general")}</option>
            {vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.name}</option>)}
          </select>
        </label>
        <label className="text-sm">{t("category")}
          <select name="category" defaultValue={expense?.category ?? "other"} className={input}>
            {expenseCategories.map((category) => <option key={category} value={category}>{t(category)}</option>)}
          </select>
        </label>
        <label className="text-sm">{t("amount", { currency: ui(currency) })}
          <ValidatedField>
            <input name="amount" inputMode={currency === "toman" ? "decimal" : "numeric"} required maxLength={16}
              defaultValue={expense ? expenseInputAmount(expense.amountRials, currency) : ""} dir="ltr" className={input} />
          </ValidatedField>
        </label>
        <DateField label={t("occurredOn")} name="occurredOn" defaultValue={expense?.occurredOn ?? today} required className={input} />
      </div>
      <label className="block text-sm">{t("notes")}
        <ValidatedField>
          <textarea name="notes" rows={2} maxLength={2000} defaultValue={expense?.notes ?? ""} className={input} />
        </ValidatedField>
      </label>
    </RecordEditor>
  );
}
