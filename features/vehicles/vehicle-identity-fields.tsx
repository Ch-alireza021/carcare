"use client";

import { ValidatedField } from "@/components/validated-form";
import { ChevronDown, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useId, useRef, useState } from "react";
import { normalizeCatalogName, vehicleCatalog } from "./vehicle-catalog";

type CatalogName = (typeof vehicleCatalog)[string]["name"];

const makes = Object.values(vehicleCatalog);
const makeNames = makes.map(({ name }) => name);

export function VehicleIdentityFields({ initialMake, initialModel }: { initialMake: string; initialModel: string }) {
  const [make, setMake] = useState(initialMake);
  const [model, setModel] = useState(initialModel);
  const makeKey = normalizeCatalogName(make);
  const selectedMake = makes.find(({ name }) => name.some((alias) => normalizeCatalogName(alias) === makeKey));

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <CatalogField field="make" options={makeNames} value={make} onChange={(next) => {
        if (next !== make && !selectedMake?.name.some((alias) => normalizeCatalogName(alias) === normalizeCatalogName(next))) {
          setModel("");
        }
        setMake(next);
      }} />
      <CatalogField field="model" options={selectedMake?.models ?? []} value={model} onChange={setModel} />
    </div>
  );
}

function CatalogField({ field, options, value, onChange }: {
  field: "make" | "model";
  options: readonly CatalogName[];
  value: string;
  onChange: (value: string) => void;
}) {
  const t = useTranslations("ui");
  const persian = useLocale() === "fa";
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const query = normalizeCatalogName(value);
  const matches = showAll ? options : options.filter((option) => option.some((alias) => normalizeCatalogName(alias).includes(query)));

  function close() {
    setOpen(false);
    setShowAll(false);
  }

  return (
    <div className="relative min-w-0"
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          inputRef.current?.focus();
          close();
        }
      }}>
      <label htmlFor={id} className="text-sm font-semibold">{t(field)}</label>
      <div className="relative mt-2">
        <Search aria-hidden="true" size={17} className="pointer-events-none absolute start-3 top-6 -translate-y-1/2 text-slate-500" />
        <ValidatedField>
          <input ref={inputRef} id={id} name={field} value={value} required maxLength={100}
            autoComplete="off" dir="auto" placeholder={t(field === "make" ? "searchVehicleMake" : "searchVehicleModel")}
            aria-describedby={`${id}-hint`}
            className="min-h-12 w-full rounded-xl border border-slate-300 bg-white pe-12 ps-10 text-base"
            onFocus={() => setOpen(options.length > 0)}
            onChange={(event) => { onChange(event.target.value); setShowAll(false); setOpen(options.length > 0); }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" && open && matches.length) {
                event.preventDefault();
                listRef.current?.querySelector("button")?.focus();
              }
            }} />
        </ValidatedField>
        {options.length > 0 && (
          <button type="button" className="absolute end-0 top-0 grid h-12 w-11 place-items-center rounded-e-xl text-slate-700 hover:bg-slate-100"
            aria-label={t(field === "make" ? "browseVehicleMakes" : "browseVehicleModels")}
            aria-expanded={open} aria-controls={`${id}-choices`}
            onClick={() => { setOpen(!open || !showAll); setShowAll(!open || !showAll); }}>
            <ChevronDown aria-hidden="true" size={18} />
          </button>
        )}
      </div>
      <p id={`${id}-hint`} className="mt-2 text-xs leading-relaxed text-slate-600">{t("vehicleManualEntry")}</p>
      <div id={`${id}-choices`} ref={listRef} hidden={!open}
        className="absolute inset-x-0 top-[4.75rem] z-20 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
        {matches.length ? matches.map(([en, fa]) => (
          <button key={en} type="button" className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-start text-sm hover:bg-orange-50 focus-visible:bg-orange-50"
            onClick={() => { onChange(persian ? fa : en); inputRef.current?.focus(); close(); }}>
            <bdi>{persian ? fa : en}</bdi>
            <bdi aria-hidden="true" className="text-xs text-slate-500">{persian ? en : fa}</bdi>
          </button>
        )) : <p className="p-3 text-sm text-slate-600" role="status">{t("vehicleNoCatalogMatch")}</p>}
      </div>
    </div>
  );
}
