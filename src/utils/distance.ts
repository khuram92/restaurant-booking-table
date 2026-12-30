import type { Coordinates } from "./location";

export const NEARBY_KM = 50;

/** Straight-line distance in km. */
export const distanceKm = (a: Coordinates, b: Coordinates): number => {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
      Math.cos(rad(b.latitude)) *
      Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
};

const formatKm = (km: number) => {
  const meters = Math.round(km * 10) * 100;
  if (meters < 1000) return `${Math.max(100, meters)} m`;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
};

/** Adds a distance label to each restaurant. nearbyOnly keeps the close ones, nearest first. */
export const withDistance = <T extends Partial<Coordinates>>(
  items: T[],
  me: Coordinates | null,
  nearbyOnly: boolean,
): (T & { distance?: string })[] => {
  const measured = items.map((item) => {
    const { latitude, longitude } = item;
    const km =
      me && latitude !== undefined && longitude !== undefined
        ? distanceKm(me, { latitude, longitude })
        : null;
    return {
      km,
      item: { ...item, distance: km === null ? undefined : formatKm(km) },
    };
  });

  if (!nearbyOnly) return measured.map((m) => m.item);

  return measured
    .filter((m) => m.km !== null && m.km <= NEARBY_KM)
    .sort((a, b) => (a.km ?? 0) - (b.km ?? 0))
    .map((m) => m.item);
};
