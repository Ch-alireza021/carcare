import { redirect } from "next/navigation";
import { getCurrentUser } from "@/features/auth/server/session";
import { listGarageVehicles } from "@/features/vehicles/server/vehicles";
import { VehicleGarage } from "@/features/vehicles/vehicle-garage";

export default async function VehiclesPage({ params, searchParams }: PageProps<"/[locale]/vehicles">) {
  const [{ locale }, search] = await Promise.all([params, searchParams]);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  return <VehicleGarage vehicles={await listGarageVehicles(user.id)} search={search} />;
}
