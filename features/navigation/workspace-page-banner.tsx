import { getTranslations } from "next-intl/server";
import { WorkspaceBanner } from "@/components/workspace-banner";
import type { Section } from "./sections";
import { workspaceIcons } from "./workspace-icons";

export async function WorkspacePageBanner({ section, description }: { section: Section; description?: string }) {
  const nav = await getTranslations("nav");
  return <WorkspaceBanner icon={workspaceIcons[section]} title={nav(section)} description={description} />;
}
