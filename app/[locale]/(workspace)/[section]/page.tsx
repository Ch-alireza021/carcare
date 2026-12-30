import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { PageHeading } from "@/components/page-heading";
import { isSection } from "@/features/navigation/sections";

export default async function SectionPage({ params }: PageProps<"/[locale]/[section]">) {
  const { section } = await params;
  if (!isSection(section) || section === "dashboard") notFound();

  const nav = await getTranslations("nav");
  const ui = await getTranslations("ui");

  return (
    <div className="space-y-5">
      <PageHeading>{nav(section)}</PageHeading>
      <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-700">{ui("pending")}</p>
    </div>
  );
}
