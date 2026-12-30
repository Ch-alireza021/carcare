"use client";

import { useEffect, useRef, useState } from "react";
import type { Coordinate } from "./geo";

export function useLocation() {
  const [origin, setOrigin] = useState<Coordinate | null>(null);
  const [focus, setFocus] = useState<Coordinate | null>(null);
  const [status, setStatus] = useState<"locating" | "locationFailed" | "locationDenied">();
  const watch = useRef<number | null>(null);

  function stop() {
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
    setOrigin(null);
    setFocus(null);
    setStatus(undefined);
  }

  function locate() {
    if (!navigator.geolocation) {
      setStatus("locationFailed");
      return;
    }
    if (watch.current !== null) {
      if (!status || status === "locating") {
        setFocus(origin && { ...origin });
        return;
      }
      navigator.geolocation.clearWatch(watch.current);
    }
    setStatus("locating");
    let first = true;
    watch.current = navigator.geolocation.watchPosition(({ coords }) => {
      const location = { latitude: coords.latitude, longitude: coords.longitude };
      setOrigin(location);
      setStatus(undefined);
      if (first) setFocus(location);
      first = false;
    }, (error) => {
      if (error.code === 1 && watch.current !== null) {
        navigator.geolocation.clearWatch(watch.current);
        watch.current = null;
      }
      setStatus(error.code === 1 ? "locationDenied" : "locationFailed");
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 });
  }

  useEffect(() => () => {
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
  }, []);

  return { origin, focus, status, locate, stop };
}
