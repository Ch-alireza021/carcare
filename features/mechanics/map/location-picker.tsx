"use client";

import { useTranslations } from "next-intl";
import { MapCanvas, type MapSettings } from "./map-canvas";
import { useLocation } from "./use-location";
import type { Coordinate } from "./geo";

export function LocationPicker({ map, pin, onPick }: {
  map: MapSettings; pin?: Coordinate; onPick: (point: Coordinate) => void;
}) {
  const t = useTranslations("mechanicMap");
  const mechanic = useTranslations("mechanics");
  const { origin, focus, status, locate } = useLocation();

  return (
    <div className="space-y-2">
      <p className="text-sm text-slate-700">{mechanic("pickHint")}</p>
      <button type="button" onClick={locate} disabled={status === "locating"}
        className="min-h-11 rounded-lg border border-slate-400 px-3 text-sm font-semibold">
        {t(status === "locating" ? "locating" : "locate")}
      </button>
      {status && status !== "locating" && <p role="status" className="text-sm text-red-800">{t(status)}</p>}
      <MapCanvas {...map} initial={pin} fitPoints={false} origin={origin} focus={focus}
        points={pin ? [{ ...pin, id: "pin", name: mechanic("chosenLocation") }] : []} onPick={onPick} />
    </div>
  );
}
