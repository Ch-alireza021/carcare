import { ArrowLeft, CarFront } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { WorkspaceBanner } from "@/components/workspace-banner";
import { Link } from "@/i18n/navigation";

export async function VehicleHero({ name, make, model }: { name: string; make: string; model: string }) {
  const nav = await getTranslations("nav");
  return (
    <WorkspaceBanner overlap icon={CarFront} title={<bdi className="break-words">{name}</bdi>} description={<bdi>{make} {model}</bdi>}
      back={<Link href="/vehicles" className="inline-flex min-h-11 items-center gap-2 rounded text-sm font-medium text-slate-100 hover:text-orange-200">
        <ArrowLeft aria-hidden="true" size={17} className="rtl:rotate-180" />{nav("vehicles")}
      </Link>} />
  );
}
