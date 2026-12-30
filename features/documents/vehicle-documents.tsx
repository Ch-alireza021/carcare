import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";
import { addDays } from "@/features/maintenance/due";
import { readPreferences } from "@/features/settings/server/preferences";
import { photoStorageEnabled } from "@/features/vehicles/server/photo";
import { DocumentForm } from "./document-form";
import { DocumentUpload } from "./document-upload";
import { readVehicleDocuments } from "./server/documents";

export async function VehicleDocuments({ userId, vehicleId, allowFiles }: { userId: string; vehicleId: string; allowFiles: boolean }) {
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
      <details className="rounded-xl bg-white p-5">
        <summary className="cursor-pointer font-bold">{t("add")}</summary>
        <div className="mt-4"><DocumentForm vehicleId={vehicleId} /></div>
      </details>
      {!records.length && <p className="rounded-xl bg-white p-5">{t("empty")}</p>}
      {records.map((document) => {
        const status = document.expiresOn && document.expiresOn < today ? "expired"
          : document.expiresOn && document.expiresOn <= soon ? "expiring" : null;
        const endpoint = `/api/vehicles/${vehicleId}/documents/${document.id}/file`;
        const preview = document.attachment ? `${endpoint}?version=${document.attachment.id}` : endpoint;
        return (
          <article className="space-y-3 rounded-xl bg-white p-5" key={document.id}>
            <h2 className="font-bold">{document.title}</h2>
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
            <details>
              <summary className="cursor-pointer text-sm font-semibold">{t("edit")}</summary>
              <div className="mt-3"><DocumentForm vehicleId={vehicleId} document={document} /></div>
            </details>
          </article>
        );
      })}
    </section>
  );
}
