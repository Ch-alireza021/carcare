"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { Map as LibreMap, Marker as LibreMarker } from "maplibre-gl";
import type { Coordinate } from "./geo";
import "maplibre-gl/dist/maplibre-gl.css";

export type MapPoint = Coordinate & { id: string; name: string };

export function MapCanvas({ points, tiles, attribution }: { points: MapPoint[]; tiles: string; attribution: string }) {
  const t = useTranslations("mechanicMap");
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<LibreMap | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let instance: LibreMap | undefined;

    void import("maplibre-gl").then(({ Map, NavigationControl }) => {
      if (!active || !container.current) return;
      instance = new Map({
        container: container.current,
        center: [0, 0],
        zoom: 1.5,
        style: {
          version: 8,
          sources: { basemap: { type: "raster", tiles: [tiles], tileSize: 256, maxzoom: 19, attribution } },
          layers: [{ id: "basemap", source: "basemap", type: "raster" }],
        },
        cooperativeGestures: true,
      });
      instance.addControl(new NavigationControl({ showCompass: false }));
      setMap(instance);
    }).catch(() => {
      if (active) setFailed(true);
    });

    return () => {
      active = false;
      instance?.remove();
    };
  }, [tiles, attribution]);

  useEffect(() => {
    if (!map) return;
    let active = true;
    const markers: LibreMarker[] = [];
    void import("maplibre-gl").then(({ LngLatBounds, Marker, Popup }) => {
      if (!active) return;
      const bounds = new LngLatBounds();
      for (const point of points) {
        const coordinate: [number, number] = [point.longitude, point.latitude];
        bounds.extend(coordinate);
        const marker = new Marker({ color: "#b44110" }).setLngLat(coordinate)
          .setPopup(new Popup().setText(point.name)).addTo(map);
        marker.getElement().setAttribute("aria-label", point.name);
        markers.push(marker);
      }
      if (points.length === 1) {
        map.jumpTo({ center: [points[0].longitude, points[0].latitude], zoom: 14 });
      } else if (points.length > 1) {
        map.fitBounds(bounds, { padding: 48, maxZoom: 14, duration: 0 });
      } else {
        map.jumpTo({ center: [0, 0], zoom: 1.5 });
      }
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
      markers.forEach((marker) => marker.remove());
    };
  }, [map, points]);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div ref={container} role="region" aria-label={t("canvas")} className={failed ? "hidden" : "h-72 sm:h-96"} />
      {failed && <p role="status" className="p-4 text-sm text-slate-700">{t("mapUnavailable")}</p>}
    </div>
  );
}
