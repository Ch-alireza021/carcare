import { AppShell } from "@/features/navigation/app-shell";

export default function WorkspaceLayout({ children }: LayoutProps<"/[locale]">) {
  return <AppShell>{children}</AppShell>;
}
