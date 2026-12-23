import { useMemo, useSyncExternalStore } from "react";

const MINUTE = 60_000;

const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  timer ??= setInterval(() => listeners.forEach((notify) => notify()), MINUTE / 2);

  return () => {
    listeners.delete(listener);

    if (listeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

const getMinute = () => Math.floor(Date.now() / MINUTE);

/** The current time, updated every minute. All callers share one timer. */
export function useCurrentMinute() {
  const minute = useSyncExternalStore(subscribe, getMinute, getMinute);

  return useMemo(() => new Date((minute + 1) * MINUTE - 1), [minute]);
}
