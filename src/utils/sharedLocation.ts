import { getCurrentLocation, type Coordinates } from "./location";

const FRESH_MS = 2 * 60 * 1000; // measure again after 2 minutes

// One location for the whole app, so every screen shows the same distances
let current: Coordinates | null = null;
let measuredAt = 0;
let measuring: Promise<void> | null = null;
const listeners = new Set<() => void>();

export const getSharedLocation = () => current;

export const subscribeToLocation = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Finds the phone, unless we did so moments ago. Screens asking together share one search. */
export const updateSharedLocation = (): Promise<void> => {
  if (current && Date.now() - measuredAt < FRESH_MS) return Promise.resolve();

  measuring ??= getCurrentLocation()
    .then((here) => {
      current = here;
      measuredAt = Date.now();
      listeners.forEach((listener) => listener());
    })
    .finally(() => {
      measuring = null;
    });
  return measuring;
};