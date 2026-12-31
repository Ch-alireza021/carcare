"use client";

import { ValidatedField, ValidatedForm } from "@/components/validated-form";
import { useMemo, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useActionToast } from "@/components/action-toast";
import { useCloseRecordDialog } from "@/components/record-dialog";
import { useRouter } from "@/i18n/navigation";
import { mechanicSchema, type MechanicValues } from "./validation";
import type { MapSettings } from "./map/map-canvas";
import { LocationPicker } from "./map/location-picker";
import { coordinateSchema } from "./map/route-data";
import { usePinAddress } from "./map/use-pin-address";

const input = "mt-1 block min-h-11 w-full rounded-lg border border-slate-400 px-3 py-2";
const contacts = ["name", "phone", "whatsapp"] as const;

export function MechanicForm({ catalog, mechanic, map }: {
  catalog: { id: string; label: string }[];
  mechanic?: MechanicValues & { id: string };
  map: MapSettings;
}) {
  const t = useTranslations("mechanics");
  const ui = useTranslations("ui");
  const router = useRouter();
  const notify = useActionToast();
  const closeDialog = useCloseRecordDialog();
  const [feedback, setFeedback] = useState<"saving" | "invalid" | "failed">();
  const [showMap, setShowMap] = useState(false);
  const [latitude, setLatitude] = useState(mechanic?.location?.latitude?.toString() ?? "");
  const [longitude, setLongitude] = useState(mechanic?.location?.longitude?.toString() ?? "");
  const { address: streetAddress, status: addressStatus, lookup, change, invalidate } =
    usePinAddress(mechanic?.location?.address ?? "");
  const pin = useMemo(() => latitude && longitude
    ? coordinateSchema.safeParse({ latitude: Number(latitude), longitude: Number(longitude) }).data
    : undefined, [latitude, longitude]);
  const endpoint = mechanic ? `/api/mechanics/${mechanic.id}` : "/api/mechanics";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (addressStatus === "locatingAddress") return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const latitude = values.get("latitude");
    const longitude = values.get("longitude");
    const address = values.get("address");
    const result = mechanicSchema.safeParse({
      name: values.get("name"), phone: values.get("phone"), whatsapp: values.get("whatsapp"),
      favorite: values.get("favorite") === "on", notes: values.get("notes"),
      specialties: values.getAll("specialties"),
      location: latitude || longitude || address ? {
        address, latitude: latitude ? Number(latitude) : null, longitude: longitude ? Number(longitude) : null,
      } : null,
    });

    if (!result.success) {
      setFeedback("invalid");
      return;
    }
    setFeedback("saving");
    notify("saving");

    try {
      const response = await fetch(endpoint, {
        method: mechanic ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(result.data),
      });
      if (!response.ok) {
        setFeedback(response.status === 400 ? "invalid" : "failed");
        notify("failed", t(response.status === 400 ? "invalid" : "failed"));
        return;
      }
      if (!mechanic) {
        form.reset();
        setLatitude("");
        setLongitude("");
        change("");
        setShowMap(false);
      }
      setFeedback(undefined);
      closeDialog?.();
      notify("saved");
      router.refresh();
    } catch {
      setFeedback("failed");
      notify("failed");
    }
  }

  async function remove() {
    if (!window.confirm(t("confirmDelete"))) return;
    setFeedback("saving");
    notify("saving");
    try {
      if (!(await fetch(endpoint, { method: "DELETE" })).ok) throw new Error("Delete failed");
      closeDialog?.();
      notify("deleted");
      router.refresh();
    } catch {
      setFeedback("failed");
      notify("failed");
    }
  }

  return (
    <ValidatedForm className="space-y-4" aria-label={t(mechanic ? "edit" : "add")} aria-busy={feedback === "saving"} onSubmit={submit}>
      <div className="grid gap-3 sm:grid-cols-3">
        {contacts.map((field) => (
          <label key={field} className="text-sm">{t(field)}
            <ValidatedField>
              <input name={field} type={field === "name" ? "text" : "tel"} required={field === "name"}
                dir={field === "name" ? undefined : "ltr"} maxLength={field === "name" ? 120 : 30}
                defaultValue={mechanic?.[field] ?? ""} className={input} />
            </ValidatedField>
          </label>
        ))}
      </div>
      <fieldset>
        <legend className="mb-1 text-sm font-semibold">{t("specialties")}</legend>
        <div className="grid gap-1 sm:grid-cols-2">
          {catalog.map((item) => (
            <label key={item.id} className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" name="specialties" value={item.id} defaultChecked={mechanic?.specialties.includes(item.id)} />
              {item.label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex min-h-11 items-center gap-2 text-sm">
        <input type="checkbox" name="favorite" defaultChecked={mechanic?.favorite} />{t("favorite")}
      </label>
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="text-sm font-semibold">{t("location")}</legend>
        <div className="space-y-2 sm:col-span-2">
          <button type="button" aria-expanded={showMap} onClick={() => setShowMap(!showMap)}
            className="min-h-11 rounded-lg border border-slate-400 px-3 text-sm font-semibold">
            {t(showMap ? "hideMap" : "pickOnMap")}
          </button>
          {showMap && <LocationPicker map={map} pin={pin} onPick={(point) => {
            setLatitude(point.latitude.toFixed(6));
            setLongitude(point.longitude.toFixed(6));
            lookup(point);
          }} />}
        </div>
        <label className="text-sm">{t("latitude")}
          <ValidatedField>
            <input name="latitude" type="number" step="any" min={-85.05} max={85.05} value={latitude}
              onChange={(event) => { setLatitude(event.target.value); invalidate(); }} className={input} />
          </ValidatedField>
        </label>
        <label className="text-sm">{t("longitude")}
          <ValidatedField>
            <input name="longitude" type="number" step="any" min={-180} max={180} value={longitude}
              onChange={(event) => { setLongitude(event.target.value); invalidate(); }} className={input} />
          </ValidatedField>
        </label>
        <label className="text-sm sm:col-span-2">{t("address")}
          <ValidatedField>
            <input name="address" maxLength={300} value={streetAddress} onChange={(event) => change(event.target.value)} className={input} />
          </ValidatedField>
        </label>
        {addressStatus && <p role="status" className="text-sm text-slate-700 sm:col-span-2">{t(addressStatus)}</p>}
        {!showMap && pin && <button type="button" onClick={() => lookup(pin)} disabled={addressStatus === "locatingAddress"}
          className="min-h-11 justify-self-start text-sm font-semibold underline sm:col-span-2">{t("findAddress")}</button>}
        {(showMap || pin) && <p className="text-xs text-slate-600 sm:col-span-2">
          {t("addressProvider")} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">© OpenStreetMap</a>
        </p>}
      </fieldset>
      <label className="block text-sm">{t("notes")}
        <ValidatedField>
          <textarea name="notes" rows={2} maxLength={2000} defaultValue={mechanic?.notes} className={input} />
        </ValidatedField>
      </label>
      <div className="flex flex-wrap gap-3">
        <button disabled={feedback === "saving" || addressStatus === "locatingAddress"} className="min-h-11 rounded-lg bg-[var(--accent)] px-4 font-semibold disabled:opacity-60">
          {ui(feedback === "saving" ? "saving" : "save")}
        </button>
        {mechanic && <button type="button" disabled={feedback === "saving"} onClick={remove} className="min-h-11 px-2 text-sm font-semibold text-red-800">{t("delete")}</button>}
      </div>
      {(feedback === "invalid" || feedback === "failed") && <p role="alert">{t(feedback)}</p>}
    </ValidatedForm>
  );
}
