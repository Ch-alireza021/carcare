import type { LucideIcon } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { PageHeading } from "./page-heading";

export function WorkspaceBanner({ title, icon: Icon, description, back, overlap = false }: {
  title: ReactNode; icon: LucideIcon; description?: ReactNode; back?: ReactNode; overlap?: boolean;
}) {
  return (
    <header className={`relative isolate overflow-hidden rounded-[1.4rem] border border-slate-950/60 bg-[#0d172e] px-4 text-white sm:px-7 ${back ? "pt-3 sm:pt-4" : "flex min-h-28 items-center py-4 sm:min-h-32"} ${overlap ? "min-h-44 pb-12 lg:min-h-48" : "pb-4"}`}>
      <Image src="/vehicle-hero.webp" alt="" fill sizes="100vw" className="vehicle-hero-image -z-20 object-cover object-[center_55%]" />
      <div aria-hidden="true" className="vehicle-hero-shade absolute inset-0 -z-10" />
      <div aria-hidden="true" className="pointer-events-none absolute -end-16 -top-8 -z-10 h-48 w-52 rounded-se-full border-e-[11px] border-t-[11px] border-orange-500 sm:-end-10 sm:-top-14 sm:h-64 sm:w-72 sm:border-e-[16px] sm:border-t-[16px]" />
      {back}
      <div className="flex max-w-[42rem] items-start gap-3 sm:items-center sm:gap-4">
        <span className={`grid size-10 shrink-0 place-items-center text-orange-300 sm:size-12 ${back ? "rounded-xl border border-white/30 bg-slate-950/40" : ""}`}>
          <Icon aria-hidden="true" size={29} />
        </span>
        <div className="min-w-0">
          <PageHeading>{title}</PageHeading>
          {description && <p className="mt-1 break-words text-sm text-slate-200 sm:mt-2">{description}</p>}
        </div>
      </div>
    </header>
  );
}
