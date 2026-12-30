import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/server/session";
import { readVehicle } from "@/features/vehicles/server/vehicles";
import { photoStorageEnabled } from "@/features/vehicles/server/photo";
import { VehicleEditor } from "@/features/vehicles/vehicle-editor";
import { vehicleIdSchema } from "@/features/vehicles/validation";

export default async function EditVehiclePage({ params }: PageProps<"/[locale]/vehicles/[id]/edit">) {
  const { id, locale } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  if (!vehicleIdSchema.safeParse(id).success) notFound();
  const vehicle = await readVehicle(user.id, id);
  if (!vehicle) notFound();
  return <VehicleEditor vehicle={vehicle} canUploadPhoto={!user.demoExpiresAt && photoStorageEnabled()} />;
}
