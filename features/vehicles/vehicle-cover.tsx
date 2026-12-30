import { CarFront } from "lucide-react";
import Image from "next/image";
import { vehiclePhotoUrl } from "./vehicle-photo-url";

export function VehicleCover({ id, name, photoKey, priority = false }: {
  id: string;
  name: string;
  photoKey: string | null;
  priority?: boolean;
}) {
  return (
    <div className="relative grid aspect-[16/9] place-items-center overflow-hidden bg-gradient-to-br from-slate-950 via-slate-800 to-slate-600">
      {photoKey ? (
        <Image src={vehiclePhotoUrl(id, photoKey)}
          alt={name} fill sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
          className="object-cover" loading={priority ? "eager" : "lazy"} unoptimized />
      ) : <CarFront aria-hidden="true" size={76} strokeWidth={1} className="text-orange-200" />}
    </div>
  );
}
