"use client";

import { useTranslations } from "next-intl";
import { RecordEditor, recordInputClass as input } from "@/components/record-editor";
import { maximumMileage } from "@/features/vehicles/validation";
import { partSchema, type PartValues } from "./validation";

export function PartForm({ vehicleId, repairs, part }: {
  vehicleId: string; repairs: { id: string; title: string }[]; part?: PartValues & { id: string };
}) {
  const t = useTranslations("parts");

  function payload(data: FormData) {
    const km = data.get("replacementMileage");
    const result = partSchema.safeParse({
      ...Object.fromEntries(data),
      installedOn: data.get("installedOn") || null,
      replacementOn: data.get("replacementOn") || null,
      replacementMileage: km ? Number(km) : null,
      repairOrderId: data.get("repairOrderId") || null,
    });
    return result.success ? result.data : null;
  }

  return (
    <RecordEditor endpoint={`/api/vehicles/${vehicleId}/parts${part ? `/${part.id}` : ""}`}
      existing={!!part} label={t(part ? "edit" : "add")} deleteLabel={t("delete")} confirmation={t("confirmDelete")} payload={payload}>
      <div className="grid gap-3 sm:grid-cols-2">
        {(["name", "brand", "partNumber"] as const).map((field) => (
          <label key={field} className="text-sm">{t(field)}
            <input name={field} className={input} required={field === "name"} maxLength={field === "name" ? 120 : field === "brand" ? 100 : 80}
              defaultValue={part?.[field] ?? ""} />
          </label>
        ))}
        <label className="text-sm">{t("repair")}
          <select name="repairOrderId" className={input} defaultValue={part?.repairOrderId ?? ""}>
            <option value="">{t("noRepair")}</option>
            {repairs.map((repair) => <option key={repair.id} value={repair.id}>{repair.title}</option>)}
          </select>
        </label>
        {(["installedOn", "replacementOn"] as const).map((field) => (
          <label key={field} className="text-sm">{t(field)}
            <input name={field} type="date" defaultValue={part?.[field] ?? ""} className={input} />
          </label>
        ))}
        <label className="text-sm">{t("replacementMileage")}
          <input name="replacementMileage" type="number" min={0} max={maximumMileage} defaultValue={part?.replacementMileage ?? ""} className={input} />
        </label>
      </div>
      <label className="block text-sm">{t("notes")}
        <textarea name="notes" rows={2} maxLength={2000} defaultValue={part?.notes ?? ""} className={input} />
      </label>
    </RecordEditor>
  );
}
