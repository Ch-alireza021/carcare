import { useTranslations } from "next-intl";
import { PageHeading } from "@/components/page-heading";
import { sectionPath, sections } from "@/features/navigation/sections";
import { Link } from "@/i18n/navigation";

export default function MorePage() {
  const nav = useTranslations("nav");
  const ui = useTranslations("ui");

  return (
    <div className="space-y-5">
      <PageHeading>{ui("entireMenu")}</PageHeading>
      <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {sections.map((section) => (
          <li key={section}>
            <Link href={sectionPath(section)} className="block px-4 py-3 text-sm hover:bg-orange-50">
              {nav(section)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
