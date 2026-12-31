import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export function WorkspaceSectionTitle({ icon: Icon, as: Title = "h2", children }: {
  icon: LucideIcon; as?: "h2" | "h3"; children: ReactNode;
}) {
  return (
    <Title className="flex min-w-0 items-center gap-2.5 break-words text-base font-extrabold text-slate-950 sm:text-lg">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-orange-50 text-orange-800">
        <Icon size={21} aria-hidden="true" />
      </span>
      <span className="min-w-0">{children}</span>
    </Title>
  );
}
