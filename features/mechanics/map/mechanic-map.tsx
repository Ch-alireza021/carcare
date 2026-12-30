"use client";

import { useMemo, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { distanceKm, mapLink, type Coordinate } from "./geo";
import { MapCanvas, type MapPoint } from "./map-canvas";

type Point = MapPoint & { address: string | null; specialties: string[] };

export function MechanicMap({ points, catalog, tiles, attribution }: {
  points: Point[]; catalog: { id: string; label: string }[]; tiles: string; attribution: string;
}) {
  const t = useTranslations("mechanicMap");
  const format = useFormatter();
  const [specialty, setSpecialty] = useState("");
  const [radius, setRadius] = useState("");
  const [origin, setOrigin] = useState<Coordinate | null>(null);
  const [locationStatus, setLocationStatus] = useState<"locating" | "locationFailed">();

  const results = useMemo(() => points
    .filter((point) => !specialty || point.specialties.includes(specialty))
    .map((point) => ({ point, distance: origin ? distanceKm(origin, point) : null }))
    .filter(({ distance }) => !radius || distance === null || distance <= Number(radius))
    .sort((left, right) => (left.distance ?? 0) - (right.distance ?? 0)), [points, specialty, radius, origin]);
  const markers = useMemo(() => results.map(({ point }) => point), [results]);

  function locate() {
    if (!navigator.geolocation) {
      setLocationStatus("locationFailed");
      return;
    }
    setLocationStatus("locating");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      setOrigin({ latitude: coords.latitude, longitude: coords.longitude });
      setLocationStatus(undefined);
    }, () => setLocationStatus("locationFailed"), { timeout: 8000, maximumAge: 60000 });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 rounded-xl bg-white p-4">
        <label className="block grow text-sm">{t("specialty")}
          <select value={specialty} onChange={(event) => setSpecialty(event.target.value)} className="mt-1 block min-h-11 w-full rounded border border-slate-400 px-3">
            <option value="">{t("all")}</option>
            {catalog.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        {origin && <label className="block grow text-sm">{t("distance")}
          <select value={radius} onChange={(event) => setRadius(event.target.value)} className="mt-1 block min-h-11 w-full rounded border border-slate-400 px-3">
            <option value="">{t("anyDistance")}</option>
            {[5, 15, 50].map((km) => <option key={km} value={km}>{t("km", { value: km })}</option>)}
          </select>
        </label>}
        <button type="button" onClick={locate} disabled={locationStatus === "locating"} className="min-h-11 rounded-lg bg-[var(--accent)] px-4 font-semibold">
          {t(locationStatus === "locating" ? "locating" : "locate")}
        </button>
        {locationStatus === "locationFailed" && <p role="status" className="basis-full text-sm text-red-800">{t("locationFailed")}</p>}
      </div>
      {points.length ? <MapCanvas points={markers} tiles={tiles} attribution={attribution} /> : null}
      <section aria-label={t("savedLocations")} className="rounded-xl bg-white p-4">
        <h2 className="font-bold">{t("savedLocations")}</h2>
        {!results.length && <p className="mt-2 text-sm text-slate-600">{t(points.length ? "noMatches" : "empty")}</p>}
        {!points.length && <Link href="/mechanics" className="mt-3 inline-block underline">{t("directory")}</Link>}
        <ul className="divide-y divide-slate-200">
          {results.map(({ point, distance }) => (
            <li key={point.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <h3 className="font-semibold">{point.name}</h3>
                {point.address && <p className="text-sm">{point.address}</p>}
                {distance !== null && <p className="text-sm text-slate-600">{t("km", { value: format.number(distance, { maximumFractionDigits: 1 }) })}</p>}
              </div>
              <a className="inline-flex min-h-11 items-center text-sm underline" href={mapLink(point, origin)} target="_blank" rel="noreferrer">
                {t(origin ? "directions" : "open")}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
