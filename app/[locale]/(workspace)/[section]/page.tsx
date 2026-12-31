import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { WorkspacePageBanner } from "@/features/navigation/workspace-page-banner";
import { isSection } from "@/features/navigation/sections";

export default async function SectionPage({ params }: PageProps<"/[locale]/[section]">) {
  const { section } = await params;
  if (!isSection(section) || section === "dashboard") notFound();

  const ui = await getTranslations("ui");

  return (
    <div className="space-y-5">
      <WorkspacePageBanner section={section} />
      <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">{ui("pending")}</p>
    </div>
  );
}
