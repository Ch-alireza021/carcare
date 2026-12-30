import { getLocale, getTranslations } from "next-intl/server";
import { MechanicForm } from "./mechanic-form";
import { readDirectory } from "./server/mechanics";

export async function MechanicDirectory({ userId }: { userId: string }) {
  const [locale, t, data] = await Promise.all([getLocale(), getTranslations("mechanics"), readDirectory(userId)]);
  const language = locale === "fa" ? "fa" : "en";
  const catalog = data.catalog.map((item) => ({ id: item.id, label: item[language] }));
  const names = new Map(catalog.map(({ id, label }) => [id, label]));

  return (
    <section className="space-y-4">
      <details className="rounded-xl bg-white p-5">
        <summary className="cursor-pointer font-bold">{t("add")}</summary>
        <div className="mt-4"><MechanicForm catalog={catalog} /></div>
      </details>
      {!data.records.length && <p className="rounded-xl bg-white p-5">{t("empty")}</p>}
      {data.records.map((record) => (
        <article className="space-y-3 rounded-xl bg-white p-5" key={record.id}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-bold">{record.name}</h2>
            {record.favorite && <span className="text-sm font-semibold">{t("favorite")}</span>}
          </div>
          <p className="text-sm text-slate-700">{record.specialties.map((id) => names.get(id)).join(" · ")}</p>
          {record.location?.address && <p className="text-sm">{record.location.address}</p>}
          {record.notes && <p className="whitespace-pre-wrap break-words text-sm">{record.notes}</p>}
          <div className="flex flex-wrap gap-4">
            {record.phone && <a className="inline-flex min-h-11 items-center text-sm underline" href={`tel:${record.phone.replace(/[^+\d]/g, "")}`}>{t("call")}</a>}
            {record.whatsapp && <a className="inline-flex min-h-11 items-center text-sm underline" href={`https://wa.me/${record.whatsapp.replace(/^\+/, "")}`} target="_blank" rel="noreferrer">{t("whatsapp")}</a>}
          </div>
          <details>
            <summary className="cursor-pointer text-sm font-semibold">{t("edit")}</summary>
            <div className="mt-3"><MechanicForm catalog={catalog} mechanic={{
              ...record, phone: record.phone ?? "", whatsapp: record.whatsapp ?? "", notes: record.notes ?? "",
              location: record.location ? { ...record.location, address: record.location.address ?? "" } : null,
            }} /></div>
          </details>
        </article>
      ))}
    </section>
  );
}
