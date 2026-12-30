import "server-only";
import { z } from "zod";
import type { Coordinate } from "../map/geo";

const properties = z.object({
  name: z.string().optional(), street: z.string().optional(), housenumber: z.string().optional(),
  locality: z.string().optional(), district: z.string().optional(), city: z.string().optional(),
  county: z.string().optional(), state: z.string().optional(), country: z.string().optional(),
});
const result = z.object({ features: z.array(z.object({ properties })) });
const cache = new Map<string, { address: string | null; expires: number }>();
let nextPublicRequest = 0;

export async function reverseAddress({ latitude, longitude }: Coordinate, locale: "fa" | "en") {
  const endpoint = process.env.MAP_GEOCODING_URL;
  const url = new URL("reverse", `${(endpoint || "https://photon.komoot.io").replace(/\/$/, "")}/`);
  url.search = new URLSearchParams({ lat: latitude.toFixed(5), lon: longitude.toFixed(5), limit: "1" }).toString();
  if (locale === "en") url.searchParams.set("lang", "en");
  const key = url.href;
  const now = Date.now();
  const cached = cache.get(key);
  if (cached && cached.expires > now) return { address: cached.address };
  if (!endpoint && now < nextPublicRequest) return { limited: true } as const;
  if (!endpoint) nextPublicRequest = now + 1000;

  const response = await fetch(url, {
    headers: { "User-Agent": "CarCare/0.1 (+https://github.com/Ch-alireza021/carcare)" },
    cache: "no-store",
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error("Address service unavailable");
  const data = result.parse(await response.json()).features[0]?.properties;
  const fields = data ? [data.name, [data.street, data.housenumber].filter(Boolean).join(" "),
    data.locality, data.district, data.city ?? data.county, data.state, data.country] : [];
  const address = Array.from(new Set(fields.map((field) => field?.trim()).filter(Boolean)))
    .join(locale === "fa" ? "، " : ", ").slice(0, 300) || null;
  if (cache.size >= 256) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { address, expires: now + 60 * 60 * 1000 });
  return { address };
}
