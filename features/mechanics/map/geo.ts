export type Coordinate = { latitude: number; longitude: number };

export function distanceKm(from: Coordinate, to: Coordinate) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const deltaLatitude = radians(to.latitude - from.latitude);
  const deltaLongitude = radians(to.longitude - from.longitude);
  const a = Math.sin(deltaLatitude / 2) ** 2 + Math.cos(radians(from.latitude)) *
    Math.cos(radians(to.latitude)) * Math.sin(deltaLongitude / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function mapLink(destination: Coordinate, origin: Coordinate | null) {
  if (origin) {
    const route = [origin, destination].map((point) => `${point.latitude},${point.longitude}`).join(";");
    const params = new URLSearchParams({ engine: "fossgis_osrm_car", route });
    return `https://www.openstreetmap.org/directions?${params}`;
  }
  const params = new URLSearchParams({ mlat: String(destination.latitude), mlon: String(destination.longitude) });
  return `https://www.openstreetmap.org/?${params}#map=16/${destination.latitude}/${destination.longitude}`;
}
