import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** False on the server and during hydration, for content that only the browser knows. */
export function useIsHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
