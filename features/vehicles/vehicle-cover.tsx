import Image from "next/image";
import { vehiclePhotoPlaceholder, vehiclePhotoUrl } from "./vehicle-photo-url";

export function VehicleCover({ id, name, photoKey, priority = false, compact = false, wide = false }: {
  id: string;
  name: string;
  photoKey: string | null;
  priority?: boolean;
  compact?: boolean;
  wide?: boolean;
}) {
  return (
    <div className={`relative grid aspect-[16/9] place-items-center overflow-hidden bg-gradient-to-br from-slate-950 via-slate-800 to-slate-600 ${wide ? "lg:aspect-[2.1]" : ""}`}>
      <Image key={photoKey ?? "placeholder"} src={photoKey ? vehiclePhotoUrl(id, photoKey) : vehiclePhotoPlaceholder}
        alt={compact || !photoKey ? "" : name} fill sizes={compact ? "64px" : "(min-width: 1024px) 480px, (min-width: 640px) 50vw, 100vw"}
        className="object-cover" loading={priority ? "eager" : "lazy"} unoptimized={Boolean(photoKey)} />
    </div>
  );
}
