export const vehicleSections = ["overview", "odometer", "repairs", "maintenance", "parts", "documents"] as const;
export type VehicleSection = (typeof vehicleSections)[number];

export function isVehicleSection(value: string): value is VehicleSection {
  return vehicleSections.some((section) => section === value);
}

export function vehicleSectionPath(id: string, section: VehicleSection) {
  const overview = `/vehicles/${id}`;
  return section === "overview" ? overview : `${overview}/${section}`;
}
