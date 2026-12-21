import { useSyncExternalStore } from "react";

const query = "(width < 48rem)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(query);

  media.addEventListener("change", onChange);
  
  return () => media.removeEventListener("change", onChange);
}

function getLayout() {
  return window.matchMedia(query).matches ? "single" : "split";
}

export function useCatalogLayout() {

  return useSyncExternalStore(subscribe, getLayout, () => null);
}
