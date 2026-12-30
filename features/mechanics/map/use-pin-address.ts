"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import type { Coordinate } from "./geo";

export function usePinAddress(initial: string) {
  const locale = useLocale();
  const [address, setAddress] = useState(initial);
  const [status, setStatus] = useState<"locatingAddress" | "addressUnavailable">();
  const pending = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suggested = useRef(false);

  function cancel() {
    pending.current?.abort();
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
    setStatus(undefined);
  }

  function change(value: string) {
    cancel();
    suggested.current = false;
    setAddress(value);
  }

  function invalidate() {
    cancel();
    if (suggested.current) setAddress("");
    suggested.current = false;
  }

  function lookup(point: Coordinate) {
    invalidate();
    setStatus("locatingAddress");
    const controller = new AbortController();
    pending.current = controller;

    async function requestAddress(retry: boolean) {
      try {
        const response = await fetch("/api/mechanic-address", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ point, locale: locale === "fa" ? "fa" : "en" }),
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        if (response.status === 429 && retry) {
          timer.current = setTimeout(() => { void requestAddress(false); }, 1100);
          return;
        }
        if (!response.ok) throw new Error("Address unavailable");
        const data = await response.json() as { address: string | null };
        if (controller.signal.aborted) return;
        if (data.address) {
          suggested.current = true;
          setAddress(data.address);
        }
        setStatus(data.address ? undefined : "addressUnavailable");
      } catch {
        if (!controller.signal.aborted) setStatus("addressUnavailable");
      }
    }

    timer.current = setTimeout(() => { void requestAddress(true); }, 350);
  }

  useEffect(() => () => {
    pending.current?.abort();
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  return { address, status, lookup, change, invalidate };
}
