import "server-only";
import { z } from "zod";
import type { Coordinate } from "../map/geo";
import type { DrivingRoute } from "../map/route-data";

const position = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const responseSchema = z.object({
  routes: z.array(z.object({
    distance: z.number().nonnegative(),
    duration: z.number().nonnegative(),
    geometry: z.object({ type: z.literal("LineString"), coordinates: z.array(position).min(2) }),
    legs: z.array(z.object({ steps: z.array(z.object({
      name: z.string(),
      distance: z.number().nonnegative(),
      maneuver: z.object({
        type: z.string(), modifier: z.string().optional(), location: position, exit: z.number().optional(),
      }),
    })) })),
  })).min(1),
});

let lastPublicRequest = 0;

export async function fetchDrivingRoute(origin: Coordinate, destination: Coordinate): Promise<DrivingRoute | null> {
  const endpoint = process.env.MAP_ROUTING_URL;
  if (!endpoint && Date.now() - lastPublicRequest < 1000) throw new Error("Route provider rate limit");
  if (!endpoint) lastPublicRequest = Date.now();
  const coordinates = [origin, destination].map(({ longitude, latitude }) => `${longitude},${latitude}`).join(";");
  const url = new URL(`${(endpoint || "https://router.project-osrm.org").replace(/\/$/, "")}/route/v1/driving/${coordinates}`);
  url.search = new URLSearchParams({ steps: "true", overview: "full", geometries: "geojson", generate_hints: "false" }).toString();
  const response = await fetch(url, {
    headers: { "User-Agent": "CarCare/0.1 (+https://github.com/Ch-alireza021/carcare)" },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const payload: unknown = await response.json();
  if (typeof payload === "object" && payload && "code" in payload &&
      (payload.code === "NoRoute" || payload.code === "NoSegment")) return null;
  if (!response.ok) throw new Error("Route provider unavailable");
  const { routes: [route] } = responseSchema.parse(payload);
  return {
    coordinates: route.geometry.coordinates,
    distance: route.distance,
    duration: route.duration,
    steps: route.legs.flatMap(({ steps }) => steps.map(({ name, distance, maneuver }) => ({
      name, distance, type: maneuver.type, modifier: maneuver.modifier, exit: maneuver.exit,
      location: { longitude: maneuver.location[0], latitude: maneuver.location[1] },
    }))),
  };
}
