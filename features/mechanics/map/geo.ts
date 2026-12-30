export type Coordinate = { latitude: number; longitude: number };

export function distanceKm(from: Coordinate, to: Coordinate) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const deltaLatitude = radians(to.latitude - from.latitude);
  const deltaLongitude = radians(to.longitude - from.longitude);
  const a = Math.sin(deltaLatitude / 2) ** 2 + Math.cos(radians(from.latitude)) *
    Math.cos(radians(to.latitude)) * Math.sin(deltaLongitude / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function routePosition(position: Coordinate, line: [number, number][]) {
  let distance = Infinity;
  let progress = 0;
  const longitudeScale = Math.cos(position.latitude * Math.PI / 180);
  for (let index = 1; index < line.length; index++) {
    const [longitude, latitude] = line[index - 1];
    const [endLongitude, endLatitude] = line[index];
    const dx = (endLongitude - longitude) * longitudeScale;
    const dy = endLatitude - latitude;
    const lengthSquared = dx * dx + dy * dy;
    const projection = lengthSquared === 0 ? 0 : (
      (position.longitude - longitude) * longitudeScale * dx + (position.latitude - latitude) * dy
    ) / lengthSquared;
    const ratio = Math.min(1, Math.max(0, projection));
    const projected = { longitude: longitude + (endLongitude - longitude) * ratio, latitude: latitude + dy * ratio };
    const currentDistance = distanceKm(position, projected);
    if (currentDistance < distance) {
      distance = currentDistance;
      progress = index - 1 + ratio;
    }
  }
  return { distance, progress };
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
