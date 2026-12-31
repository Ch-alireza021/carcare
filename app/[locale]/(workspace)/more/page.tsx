import { useTranslations } from "next-intl";
import { LayoutGrid } from "lucide-react";
import { WorkspaceBanner } from "@/components/workspace-banner";
import { workspaceIcons } from "@/features/navigation/workspace-icons";
import { sectionPath, sections } from "@/features/navigation/sections";
import { Link } from "@/i18n/navigation";

export default function MorePage() {
  const nav = useTranslations("nav");
  const ui = useTranslations("ui");

  return (
    <div className="space-y-5">
      <WorkspaceBanner title={ui("entireMenu")} icon={LayoutGrid} />
      <ul className="workspace-panel overflow-hidden divide-y divide-slate-200">
        {sections.map((section) => {
          const Icon = workspaceIcons[section];
          return (
            <li key={section}>
              <Link href={sectionPath(section)} className="flex min-h-11 items-center gap-3 px-4 py-3 text-sm hover:bg-orange-50">
                <Icon size={18} aria-hidden="true" className="text-orange-800" />{nav(section)}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
