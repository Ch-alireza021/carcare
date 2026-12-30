export const sections = ["dashboard","vehicles","repairs","maintenance","mechanics","map","parts","documents","expenses","reports","notifications","settings"] as const;
export type Section = (typeof sections)[number];

export function isSection(value: string): value is Section {
  return sections.some((section) => section === value);
}

export function sectionPath(section: Section) {
  return section === "dashboard" ? "/" : `/${section}`;
}
