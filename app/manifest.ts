import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "CarCare",
    short_name: "CarCare",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f3f4f6",
    theme_color: "#181b20",
    icons: [192, 512].map((size) => ({
      src: `/icons/carcare-${size}.png`,
      sizes: `${size}x${size}`,
      type: "image/png",
    })),
  };
}
