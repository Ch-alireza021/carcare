"use client";

import { useMemo, useRef, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { ListPagination } from "@/components/list-pagination";
import { DateField } from "@/components/date-field";
import { RecordFilterPanel } from "@/components/record-filter-panel";
import { Link } from "@/i18n/navigation";
import { recordsPerPage } from "@/lib/list-pagination";
import { matchesRecordSearch, recordSearchTerms } from "@/lib/record-search";
import { distanceKm, mapLink } from "./geo";
import { MapCanvas, type MapPoint } from "./map-canvas";
import { RouteGuide } from "./route-guide";
import { ExternalDirections } from "./external-directions";
import { useDrivingRoute } from "./use-driving-route";
import { useLocation } from "./use-location";

type Point = MapPoint & { address: string | null; specialties: string[]; createdOn: string };

export function MechanicMap({ points, catalog, tiles, attribution, initialDestination }: {
  points: Point[]; catalog: { id: string; label: string }[]; tiles: string; attribution: string;
  initialDestination?: Point;
}) {
  const t = useTranslations("mechanicMap");
  const list = useTranslations("recordList");
  const filters = useTranslations("activity");
  const format = useFormatter();
  const [specialty, setSpecialty] = useState("");
  const [radius, setRadius] = useState("");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [currentPage, setPage] = useState(1);
  const { origin, focus, status: locationStatus, locate, stop } = useLocation();
  const { destination, route, status, reset } = useDrivingRoute(origin);
  const navigation = useRef<HTMLDivElement>(null);
  const target = destination ?? initialDestination;

  const results = useMemo(() => points
    .filter((point) => !specialty || point.specialties.includes(specialty))
    .map((point) => ({ point, distance: origin ? distanceKm(origin, point) : null }))
    .filter(({ distance }) => !radius || distance === null || distance <= Number(radius))
    .sort((left, right) => (left.distance ?? 0) - (right.distance ?? 0)), [points, specialty, radius, origin]);
  const visible = useMemo(() => {
    const terms = recordSearchTerms(query);
    return results.filter(({ point }) => (!from || point.createdOn >= from) && (!to || point.createdOn <= to)
      && matchesRecordSearch(terms, [point.name, point.address]));
  }, [query, from, to, results]);
  const markers = useMemo(() => visible.map(({ point }) => point), [visible]);
  const pages = Math.max(1, Math.ceil(visible.length / recordsPerPage));
  const page = Math.min(currentPage, pages);
  const start = (page - 1) * recordsPerPage;

  function plan(point: MapPoint) {
    reset(point);
    if (!origin || locationStatus) locate();
    navigation.current?.scrollIntoView({ block: "nearest" });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 rounded-xl bg-white p-4">
        <button type="button" onClick={locate} disabled={locationStatus === "locating"} className="min-h-11 rounded-lg bg-[var(--accent)] px-4 font-semibold">
          {t(locationStatus === "locating" ? "locating" : "locate")}
        </button>
        {origin && <button type="button" className="min-h-11 px-2 text-sm underline" onClick={() => {
          stop();
          reset(null);
        }}>{t("stopLocation")}</button>}
        {locationStatus && locationStatus !== "locating" && <p role="status" className="basis-full text-sm text-red-800">{t(locationStatus)}</p>}
      </div>
      <RecordFilterPanel label={list("filtersIn", { label: t("savedLocations") })}>
        <div className="grid gap-3 border-t border-slate-200 p-3 sm:grid-cols-2 sm:p-4">
          <label className="block grow text-sm">{t("specialty")}
            <select value={specialty} onChange={(event) => { setSpecialty(event.target.value); setPage(1); }} className="mt-1 block min-h-11 w-full rounded border border-slate-400 px-3">
              <option value="">{t("all")}</option>
              {catalog.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          {origin && <label className="block grow text-sm">{t("distance")}
            <select value={radius} onChange={(event) => { setRadius(event.target.value); setPage(1); }} className="mt-1 block min-h-11 w-full rounded border border-slate-400 px-3">
              <option value="">{t("anyDistance")}</option>
              {[5, 15, 50].map((km) => <option key={km} value={km}>{t("km", { value: km })}</option>)}
            </select>
          </label>}
          <label className="text-sm font-medium sm:col-span-2">
            {list("searchIn", { label: t("savedLocations") })}
            <input type="search" value={query} maxLength={100} onChange={(event) => { setQuery(event.target.value); setPage(1); }}
              className="mt-1 block min-h-11 w-full rounded-lg border border-slate-400 px-3" />
          </label>
          <DateField name="mapFrom" label={filters("from")} className="mt-1 w-full"
            onDateChange={(value) => { setFrom(value); setPage(1); }} />
          <DateField name="mapTo" label={filters("to")} className="mt-1 w-full" min={from || undefined}
            onDateChange={(value) => { setTo(value); setPage(1); }} />
        </div>
      </RecordFilterPanel>
      <div ref={navigation} className="space-y-3">
        {target && <section aria-label={t("routeTitle")} className="space-y-3 rounded-xl bg-white p-4">
          <h2 className="font-bold">{t("routeDestination", { name: target.name })}</h2>
          {(!destination || status === "routeUnavailable" || status === "noRoute" ||
            locationStatus === "locationDenied" || locationStatus === "locationFailed") &&
            <button type="button" className="min-h-11 rounded-lg bg-[var(--accent)] px-4 font-semibold"
              onClick={() => plan(target)}>{t(destination ? "retryRoute" : "inAppDirections")}</button>}
          {destination && !origin && locationStatus === "locating" && <p role="status">{t("locating")}</p>}
          {status && <p role="status" className="text-sm">{t(status)}</p>}
          {destination && route && origin && <RouteGuide route={route} destination={destination} origin={origin} />}
          {destination && <button type="button" onClick={() => reset(null)} className="min-h-11 text-sm underline">{t("endRoute")}</button>}
          <ExternalDirections destination={target} />
        </section>}
        <MapCanvas points={markers} tiles={tiles} attribution={attribution} initial={initialDestination}
          origin={origin} focus={focus} route={route?.coordinates} fitPoints={!target} />
      </div>
      <p className="text-sm text-slate-600">{t("routingPrivacy")}</p>
      <section aria-label={t("savedLocations")} className="rounded-xl bg-white p-4">
        <h2 className="font-bold">{t("savedLocations")}</h2>
        {!visible.length && <p className="mt-2 text-sm text-slate-600">{t(points.length ? "noMatches" : "empty")}</p>}
        {!points.length && <Link href="/mechanics" className="mt-3 inline-block underline">{t("directory")}</Link>}
        <ul className="divide-y divide-slate-200">
          {visible.slice(start, start + recordsPerPage).map(({ point, distance }) => (
            <li key={point.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
              <div>
                <h3 className="font-semibold">{point.name}</h3>
                {point.address && <p className="text-sm">{point.address}</p>}
                {distance !== null && <p className="text-sm text-slate-600">{t("km", { value: format.number(distance, { maximumFractionDigits: 1 }) })}</p>}
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" className="min-h-11 text-sm font-semibold underline" onClick={() => plan(point)}>
                  {t("inAppDirections")}
                </button>
                <a className="inline-flex min-h-11 items-center text-sm underline" href={mapLink(point, origin)} target="_blank" rel="noreferrer">
                  {t(origin ? "directions" : "open")}
                </a>
              </div>
              {target?.id !== point.id && <div className="basis-full"><ExternalDirections destination={point} /></div>}
            </li>
          ))}
        </ul>
        <ListPagination label={list("pagination")} status={list("page", { page: format.number(page), total: format.number(pages) })}
          previous={page > 1 ? { onClick: () => setPage(page - 1), label: list("previous") } : undefined}
          next={page < pages ? { onClick: () => setPage(page + 1), label: list("next") } : undefined} />
      </section>
    </div>
  );
}
