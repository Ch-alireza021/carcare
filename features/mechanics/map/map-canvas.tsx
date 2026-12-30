"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { GeoJSONSource, Map as LibreMap, Marker as LibreMarker } from "maplibre-gl";
import { coordinateSchema } from "./route-data";
import type { Coordinate } from "./geo";
import "maplibre-gl/dist/maplibre-gl.css";

export type MapPoint = Coordinate & { id: string; name: string };

export type MapSettings = { tiles: string; attribution: string };

export function MapCanvas({ points, tiles, attribution, initial, origin, focus, route, onPick, fitPoints = true }: MapSettings & {
  points: MapPoint[];
  initial?: Coordinate;
  origin?: Coordinate | null;
  focus?: Coordinate | null;
  route?: [number, number][];
  onPick?: (point: Coordinate) => void;
  fitPoints?: boolean;
}) {
  const t = useTranslations("mechanicMap");
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<LibreMap | null>(null);
  const [failed, setFailed] = useState(false);
  const [start] = useState(initial);

  useEffect(() => {
    let active = true;
    let instance: LibreMap | undefined;

    void import("maplibre-gl").then(({ Map, NavigationControl, getVersion, setWorkerUrl }) => {
      if (!active || !container.current) return;
      setWorkerUrl(`/api/map-worker?v=${getVersion()}`);
      instance = new Map({
        container: container.current,
          center: start ? [start.longitude, start.latitude] : [51.389, 35.689],
          zoom: start ? 15 : 11,
        style: {
          version: 8,
          sources: {
            basemap: { type: "raster", tiles: [tiles], tileSize: 256, maxzoom: 19, attribution },
            route: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
          },
          layers: [
            { id: "basemap", source: "basemap", type: "raster" },
            { id: "route-outline", source: "route", type: "line", paint: { "line-color": "#ffffff", "line-width": 9 } },
            { id: "route", source: "route", type: "line", paint: { "line-color": "#1d4ed8", "line-width": 5 } },
          ],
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
  }, [tiles, attribution, start]);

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
      if (!fitPoints || focus || route) return;
      if (points.length === 1) {
        map.jumpTo({ center: [points[0].longitude, points[0].latitude], zoom: 14 });
      } else if (points.length > 1) {
        map.fitBounds(bounds, { padding: 48, maxZoom: 14, duration: 0 });
      }
    }).catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
      markers.forEach((marker) => marker.remove());
    };
  }, [map, points, fitPoints, focus, route]);

  useEffect(() => {
    if (!map || !onPick) return;
    const pick = ({ lngLat }: { lngLat: { lat: number; lng: number } }) => {
      const { lat, lng } = lngLat;
      const coordinate = coordinateSchema.safeParse({ latitude: lat, longitude: ((lng + 180) % 360 + 360) % 360 - 180 });
      if (coordinate.success) onPick(coordinate.data);
    };
    map.on("click", pick);
    return () => { map.off("click", pick); };
  }, [map, onPick]);

  useEffect(() => {
    if (map && focus) map.jumpTo({ center: [focus.longitude, focus.latitude], zoom: 15 });
  }, [map, focus]);

  const originMarker = useRef<LibreMarker | null>(null);
  const locationLabel = t("myPosition");
  useEffect(() => {
    if (!map || !origin) {
      originMarker.current?.remove();
      originMarker.current = null;
      return;
    }
    let active = true;
    void import("maplibre-gl").then(({ Marker }) => {
      if (!active) return;
      if (!originMarker.current) {
        const element = document.createElement("span");
        element.className = "size-5 rounded-full border-[3px] border-white bg-blue-600 shadow-md";
        element.setAttribute("role", "img");
        element.setAttribute("aria-label", locationLabel);
        originMarker.current = new Marker({ element }).setLngLat([origin.longitude, origin.latitude]).addTo(map);
      } else {
        originMarker.current.setLngLat([origin.longitude, origin.latitude]);
      }
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [map, origin, locationLabel]);

  useEffect(() => {
    if (!map) return;
    let active = true;
    const draw = () => {
      const source = map.getSource<GeoJSONSource>("route");
      source?.setData(route
        ? { type: "LineString", coordinates: route }
        : { type: "FeatureCollection", features: [] });
      if (route) void import("maplibre-gl").then(({ LngLatBounds }) => {
        if (!active) return;
        const bounds = new LngLatBounds();
        route.forEach((point) => bounds.extend(point));
        map.fitBounds(bounds, { padding: 48, maxZoom: 16, duration: 0 });
      }).catch(() => { if (active) setFailed(true); });
    };
    if (map.getSource("route")) draw();
    else map.once("load", draw);
    return () => { active = false; map.off("load", draw); };
  }, [map, route]);

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div ref={container} role="region" aria-label={t("canvas")} className={failed ? "hidden" : "h-72 sm:h-96"} />
      {onPick && map && !failed && <button type="button" className="min-h-11 px-4 text-sm font-semibold underline"
        onClick={() => {
          const center = map.getCenter().wrap();
          if (Math.abs(center.lat) <= 85.05) onPick({ latitude: center.lat, longitude: center.lng });
        }}>
        {t("pickCenter")}
      </button>}
      {failed && <p role="status" className="p-4 text-sm text-slate-700">{t("mapUnavailable")}</p>}
    </div>
  );
}
