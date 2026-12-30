import { AppShell } from "@/features/navigation/app-shell";
import { getCurrentUser } from "@/features/auth/server/session";

export default async function WorkspaceLayout({ children }: LayoutProps<"/[locale]">) {
  const user = await getCurrentUser();
  return <AppShell signedIn={Boolean(user)} demo={Boolean(user?.demoExpiresAt)}>{children}</AppShell>;
}
