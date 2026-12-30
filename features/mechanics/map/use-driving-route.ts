"use client";

import { useEffect, useRef, useState } from "react";
import { distanceKm, routePosition, type Coordinate } from "./geo";
import type { MapPoint } from "./map-canvas";
import type { DrivingRoute } from "./route-data";

export function useDrivingRoute(origin: Coordinate | null) {
  const [destination, setDestination] = useState<MapPoint | null>(null);
  const [route, setRoute] = useState<DrivingRoute | null>(null);
  const [status, setStatus] = useState<"calculating" | "routeUnavailable" | "noRoute">();
  const [revision, setRevision] = useState(0);
  const request = useRef<AbortController | null>(null);
  const lastAttempt = useRef({ revision: -1, time: 0 });

  function reset(next: MapPoint | null) {
    request.current?.abort();
    request.current = null;
    setDestination(next);
    setRoute(null);
    setStatus(undefined);
    setRevision((value) => value + 1);
  }

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (!destination || !origin || request.current) return;
    const first = lastAttempt.current.revision !== revision;
    const offRoute = route && distanceKm(origin, destination) > 0.075 &&
      routePosition(origin, route.coordinates).distance > 0.1;
    if (!first && (!offRoute || status === "routeUnavailable" || Date.now() - lastAttempt.current.time < 25000)) return;
    const controller = new AbortController();
    request.current = controller;
    lastAttempt.current = { revision, time: Date.now() };
    void fetch("/api/mechanic-route", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ mechanicId: destination.id, origin }),
      signal: controller.signal,
    }).then(async (response) => {
      if (!response.ok) throw new Error("Route unavailable");
      const data = await response.json() as DrivingRoute | null;
      if (controller.signal.aborted) return;
      setRoute(data);
      setStatus(data ? undefined : "noRoute");
    }).catch(() => {
      if (!controller.signal.aborted) setStatus("routeUnavailable");
    }).finally(() => {
      if (request.current === controller) request.current = null;
    });
  }, [destination, origin, revision, route, status]);

  const calculating = destination && origin && !route && !status;
  return { destination, route, status: calculating ? "calculating" as const : status, reset };
}
