import type { MetadataRoute } from "next";
import { siteName } from "@/features/navigation/site-name";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: siteName("fa"),
    short_name: siteName("fa"),
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f4f6f9",
    theme_color: "#181b20",
    icons: [192, 512].map((size) => ({
      src: `/icons/carcare-${size}.png`,
      sizes: `${size}x${size}`,
      type: "image/png",
    })),
  };
}
