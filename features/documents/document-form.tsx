"use client";

import { useTranslations } from "next-intl";
import { RecordEditor, recordInputClass as input } from "@/components/record-editor";
import { documentKinds, documentSchema, type DocumentValues } from "./validation";

export function DocumentForm({ vehicleId, document }: { vehicleId: string; document?: DocumentValues & { id: string } }) {
  const t = useTranslations("documents");
  return (
    <RecordEditor endpoint={`/api/vehicles/${vehicleId}/documents${document ? `/${document.id}` : ""}`}
      existing={!!document} label={t(document ? "edit" : "add")} deleteLabel={t("delete")} confirmation={t("confirmDelete")}
      payload={(data) => {
        const result = documentSchema.safeParse({ ...Object.fromEntries(data), expiresOn: data.get("expiresOn") || null });
        return result.success ? result.data : null;
      }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">{t("title")}
          <input name="title" className={input} required maxLength={120} defaultValue={document?.title} />
        </label>
        <label className="text-sm">{t("kind")}
          <select name="kind" className={input} defaultValue={document?.kind ?? "insurance"}>
            {documentKinds.map((kind) => <option key={kind} value={kind}>{t(kind)}</option>)}
          </select>
        </label>
        <label className="text-sm">{t("expires")}
          <input name="expiresOn" type="date" defaultValue={document?.expiresOn ?? ""} className={input} />
        </label>
      </div>
    </RecordEditor>
  );
}
