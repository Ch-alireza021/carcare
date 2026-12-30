import { useTranslations } from "next-intl";
import type { Coordinate } from "./geo";

export function ExternalDirections({ destination }: { destination: Coordinate }) {
  const t = useTranslations("mechanicMap");
  const { latitude, longitude } = destination;
  const latLng = `${latitude},${longitude}`;
  // Balad uses longitude first in its directions URL.
  const balad = new URLSearchParams({ destination: `${longitude},${latitude}` });
  const google = new URLSearchParams({ api: "1", destination: latLng, travelmode: "driving", dir_action: "navigate" });
  const links = [
    { name: "neshan", url: `https://neshan.org/maps/routing/car/destination/${latLng}` },
    { name: "balad", url: `https://balad.ir/directions/driving?${balad}` },
    { name: "googleMaps", url: `https://www.google.com/maps/dir/?${google}` },
  ] as const;

  return (
    <details>
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-semibold text-slate-800">{t("externalDirections")}</summary>
      <ul className="flex flex-wrap gap-2">
        {links.map(({ name, url }) => (
          <li key={name}>
            <a href={url} rel="noreferrer"
              className="inline-flex min-h-11 items-center rounded-lg border border-slate-400 px-3 text-sm font-semibold hover:bg-slate-50">
              {t(name)}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
