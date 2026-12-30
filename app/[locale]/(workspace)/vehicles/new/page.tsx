import { redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/server/session";
import { photoStorageEnabled } from "@/features/vehicles/server/photo";
import { VehicleEditor } from "@/features/vehicles/vehicle-editor";

export default async function NewVehiclePage({ params }: PageProps<"/[locale]/vehicles/new">) {
  const { locale } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  return <VehicleEditor canUploadPhoto={!user.demoExpiresAt && photoStorageEnabled()} />;
}
