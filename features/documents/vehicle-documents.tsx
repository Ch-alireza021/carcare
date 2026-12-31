import { FileText } from "lucide-react";
import { WorkspaceSectionTitle } from "@/components/workspace-section-title";
import { SearchableRecords, type ListSearch } from "@/components/searchable-records";
import { RecordDialog } from "@/components/record-dialog";
import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";
import { addDays } from "@/features/maintenance/due";
import { readPreferences } from "@/features/settings/server/preferences";
import { photoStorageEnabled } from "@/features/vehicles/server/photo";
import { DocumentForm } from "./document-form";
import { DocumentUpload } from "./document-upload";
import { readVehicleDocuments } from "./server/documents";
import { documentKinds } from "./validation";

export async function VehicleDocuments({ userId, vehicleId, allowFiles, search }: { search?: ListSearch; userId: string; vehicleId: string; allowFiles: boolean }) {
  const locale = await getLocale();
  const [t, records, preferences] = await Promise.all([
    getTranslations("documents"), readVehicleDocuments(userId, vehicleId),
    readPreferences(userId, locale === "fa" ? "fa" : "en"),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const soon = addDays(today, 30);
  const filesEnabled = allowFiles && photoStorageEnabled();
  const date = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium", calendar: preferences.calendar === "jalali" ? "persian" : "gregory", timeZone: "UTC",
  });

  return (
    <section className="space-y-4">
      <RecordDialog action="add" label={t("add")}>
        <DocumentForm vehicleId={vehicleId} />
      </RecordDialog>
      <SearchableRecords records={records} search={search}
        day={(document) => document.expiresOn}
        category={{ label: t("kind"), options: documentKinds.map((value) => ({ value, label: t(value) })),
          values: (document) => [document.kind] }}
        keywords={(document) => [document.title, t(document.kind), document.expiresOn, document.expiresOn ? date.format(new Date(`${document.expiresOn}T00:00:00Z`)) : null]}
        empty={<p className="workspace-panel p-5">{t("empty")}</p>}>
        {(visible) => <div className="space-y-3">
          {visible.map((document) => {
            const status = document.expiresOn && document.expiresOn < today ? "expired"
              : document.expiresOn && document.expiresOn <= soon ? "expiring" : null;
            const endpoint = `/api/vehicles/${vehicleId}/documents/${document.id}/file`;
            const preview = document.attachment ? `${endpoint}?version=${document.attachment.id}` : endpoint;
            return (
              <article className="space-y-3 workspace-panel p-5" key={document.id}>
                <WorkspaceSectionTitle icon={FileText}>{document.title}</WorkspaceSectionTitle>
                <p className="text-sm">{t(document.kind)}</p>
                {document.expiresOn && <p className="text-sm">{t("expiryDate", { date: date.format(new Date(`${document.expiresOn}T00:00:00Z`)) })}</p>}
                {status && <p className="text-sm font-semibold text-red-800">{t(status)}</p>}
                {filesEnabled && (
                  <div className="space-y-2">
                    {document.attachment?.mime.startsWith("image/") && <Image src={preview} alt={document.title} width={480} height={300} unoptimized className="h-auto max-h-56 w-auto rounded-lg" />}
                    {document.attachment && <a className="block text-sm underline" href={preview} target="_blank" rel="noreferrer">{t("previewFile")}</a>}
                    <DocumentUpload endpoint={endpoint} />
                  </div>
                )}
                <RecordDialog action="edit" label={t("edit")}>
                  <DocumentForm vehicleId={vehicleId} document={document} />
                </RecordDialog>
              </article>
            );
          })}
        </div>}
      </SearchableRecords>
    </section>
  );
}
