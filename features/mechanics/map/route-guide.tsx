"use client";

import { useMemo } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { distanceKm, routePosition, type Coordinate } from "./geo";
import type { MapPoint } from "./map-canvas";
import type { DrivingRoute } from "./route-data";

const modifiers = ["uturn", "sharp right", "right", "slight right", "straight", "slight left", "left", "sharp left"] as const;

export function RouteGuide({ route, origin, destination }: {
  route: DrivingRoute; origin: Coordinate; destination: MapPoint;
}) {
  const t = useTranslations("mechanicMap");
  const format = useFormatter();
  const steps = useMemo(() => route.steps.map((step) => ({
    ...step, progress: routePosition(step.location, route.coordinates).progress,
  })), [route]);
  const position = routePosition(origin, route.coordinates);
  const arrived = distanceKm(origin, destination) <= 0.045;
  const next = steps.find((step) => step.type !== "depart" && step.progress > position.progress) ?? steps.at(-1);
  const distance = (meters: number) => meters < 1000
    ? t("meters", { value: format.number(Math.round(meters)) })
    : t("km", { value: format.number(meters / 1000, { maximumFractionDigits: 1 }) });

  function instruction(step: DrivingRoute["steps"][number]) {
    if (step.type === "depart") return t("depart");
    if (step.type === "arrive") return t("arrive");
    if (step.exit && (step.type.includes("roundabout") || step.type.includes("rotary"))) {
      return t("roundaboutExit", { exit: format.number(step.exit) });
    }
    if (step.type === "roundabout" || step.type === "rotary") return t("roundabout");
    const modifier = modifiers.find((value) => value === step.modifier);
    return modifier ? t(`maneuver.${modifier}`) : t("continue");
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-700">
        {t("routeSummary", { distance: distance(route.distance), minutes: format.number(Math.max(1, Math.ceil(route.duration / 60))) })}
      </p>
      <p aria-live="polite" className="rounded-lg bg-blue-50 p-3 font-semibold text-blue-950">
        {arrived ? t("arrived") : next ? t("nextStep", {
          instruction: instruction(next), distance: distance(distanceKm(origin, next.location) * 1000),
        }) : t("continue")}
      </p>
      <details>
        <summary className="cursor-pointer py-2 text-sm font-semibold">{t("allSteps")}</summary>
        <ol className="list-decimal space-y-2 ps-6 text-sm">
          {steps.map((step, index) => (
            <li key={index}>
              {instruction(step)}{step.name ? ` · ${step.name}` : ""}{step.distance > 0 ? ` · ${distance(step.distance)}` : ""}
            </li>
          ))}
        </ol>
      </details>
      <p className="flex flex-wrap gap-2 text-xs text-slate-600">
        <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noreferrer" className="underline">OSRM / FOSSGIS</a>
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">© OpenStreetMap</a>
        <a href="https://www.openstreetmap.org/fixthemap" target="_blank" rel="noreferrer" className="underline">{t("fixMap")}</a>
      </p>
    </div>
  );
}
