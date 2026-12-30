"use client";

import { useSyncExternalStore } from "react";

const key = "carcare:sidebar-collapsed";
const changed = "carcare:sidebar-changed";
let temporaryValue: boolean | undefined;

function read() {
  try {
    return window.localStorage.getItem(key) === "true";
  } catch {
    return temporaryValue ?? false;
  }
}

function subscribe(notify: () => void) {
  window.addEventListener(changed, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(changed, notify);
    window.removeEventListener("storage", notify);
  };
}

export function useSidebarPreference() {
  const collapsed = useSyncExternalStore(subscribe, read, () => false);
  function toggle() {
    temporaryValue = !read();
    try {
      window.localStorage.setItem(key, String(temporaryValue));
    } catch {
      // The sidebar still works when storage is disabled.
    }
    window.dispatchEvent(new Event(changed));
  }
  return { collapsed, toggle };
}
