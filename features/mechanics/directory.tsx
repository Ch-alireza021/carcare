import { Wrench } from "lucide-react";
import { WorkspaceSectionTitle } from "@/components/workspace-section-title";
import { SearchableRecords, type ListSearch } from "@/components/searchable-records";
import { RecordDialog } from "@/components/record-dialog";
import { getLocale, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ExternalDirections } from "./map/external-directions";
import { MechanicForm } from "./mechanic-form";
import { readDirectory } from "./server/mechanics";
import { mapSettings } from "./server/map-settings";

export async function MechanicDirectory({ userId, search }: { search?: ListSearch; userId: string }) {
  const [locale, t, data] = await Promise.all([getLocale(), getTranslations("mechanics"), readDirectory(userId)]);
  const language = locale === "fa" ? "fa" : "en";
  const catalog = data.catalog.map((item) => ({ id: item.id, label: item[language] }));
  const names = new Map(catalog.map(({ id, label }) => [id, label]));
  const map = mapSettings();

  return (
    <section className="space-y-4">
      <Link href="/map" className="inline-flex min-h-11 items-center rounded-lg border border-slate-400 bg-white px-4 text-sm font-semibold">
        {t("openMap")}
      </Link>
      <RecordDialog action="add" label={t("add")}>
        <MechanicForm catalog={catalog} map={map} />
      </RecordDialog>
      <SearchableRecords records={data.records} search={search}
        day={(record) => record.createdAt.toISOString().slice(0, 10)}
        category={{ label: t("specialties"), options: catalog.map(({ id, label }) => ({ value: id, label })),
          values: (record) => record.specialties }}
        keywords={(record) => [record.name, record.location?.address, record.phone, record.whatsapp, record.notes, ...record.specialties.map((id) => names.get(id))]}
        empty={<p className="workspace-panel p-5">{t("empty")}</p>}>
        {(visible) => <div className="space-y-3">
          {visible.map((record) => (
            <article className="space-y-3 workspace-panel p-5" key={record.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <WorkspaceSectionTitle icon={Wrench}>{record.name}</WorkspaceSectionTitle>
                {record.favorite && <span className="text-sm font-semibold">{t("favorite")}</span>}
              </div>
              <p className="text-sm text-slate-700">{record.specialties.map((id) => names.get(id)).join(" · ")}</p>
              {record.location?.address && <p className="text-sm">{record.location.address}</p>}
              {record.notes && <p className="whitespace-pre-wrap break-words text-sm">{record.notes}</p>}
              <div className="flex flex-wrap gap-4">
                {record.location && <Link href={`/map?mechanic=${record.id}`} className="inline-flex min-h-11 items-center text-sm underline">{t("routeToMechanic")}</Link>}
                {record.phone && <a className="inline-flex min-h-11 items-center text-sm underline" href={`tel:${record.phone.replace(/[^+\d]/g, "")}`}>{t("call")}</a>}
                {record.whatsapp && <a className="inline-flex min-h-11 items-center text-sm underline" href={`https://wa.me/${record.whatsapp.replace(/^\+/, "")}`} target="_blank" rel="noreferrer">{t("whatsapp")}</a>}
              </div>
              {record.location && <ExternalDirections destination={record.location} />}
              <RecordDialog action="edit" label={t("edit")}>
                <MechanicForm catalog={catalog} map={map} mechanic={{
                  ...record, phone: record.phone ?? "", whatsapp: record.whatsapp ?? "", notes: record.notes ?? "",
                  location: record.location ? { ...record.location, address: record.location.address ?? "" } : null,
                }} />
              </RecordDialog>
            </article>
          ))}
        </div>}
      </SearchableRecords>
    </section>
  );
}
