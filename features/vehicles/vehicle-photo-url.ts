export function vehiclePhotoUrl(id: string, key: string) {
  const version = key.split("/").at(-1) ?? "";
  return `/api/vehicles/${id}/photo?v=${encodeURIComponent(version)}`;
}
export const vehiclePhotoPlaceholder = "/vehicle-placeholder.webp";
