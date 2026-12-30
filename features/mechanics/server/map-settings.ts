import "server-only";

export function mapSettings() {
  return {
    tiles: process.env.MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: process.env.MAP_TILE_ATTRIBUTION || '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>',
  };
}
