// Asks openrouteservice for a route. To change the routing service, only this file changes.
const ORS_URL = "https://api.heigit.org/openrouteservice/v2/directions";
const PROFILES = { car: "driving-car", walk: "foot-walking" } as const;

const KEEP_MS = 60 * 60 * 1000; // reuse a route for an hour
const MAX_KEPT = 500;

export type TravelMode = keyof typeof PROFILES;
export type Point = { latitude: number; longitude: number };
type Position = [number, number]; // [longitude, latitude]

export type Route = {
  distance: number; // meters
  duration: number; // seconds
  line: Position[];
  steps: { text: string; distance: number; type: number; at: Position }[];
};

/** A problem we can explain to the customer. */
export class RouteError extends Error {}

const kept = new Map<string, { route: Route; until: number }>();

// 4 decimals is about 10 meters
const keyOf = (from: Point, to: Point, mode: TravelMode) =>
  [mode, from.latitude, from.longitude, to.latitude, to.longitude]
    .map((part) => (typeof part === "number" ? part.toFixed(4) : part))
    .join();

export const getRoute = async (
  from: Point,
  to: Point,
  mode: TravelMode,
): Promise<Route> => {
  const key = keyOf(from, to, mode);
  const saved = kept.get(key);
  if (saved && saved.until > Date.now()) return saved.route;

  const apiKey = process.env.ORS_API_KEY;
  if (!apiKey) throw new Error("ORS_API_KEY is not configured");

  const response = await fetch(`${ORS_URL}/${PROFILES[mode]}/geojson`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: apiKey },
    body: JSON.stringify({
      coordinates: [
        [from.longitude, from.latitude],
        [to.longitude, to.latitude],
      ],
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    // 400 and 404 mean there is no road nearby, or the trip is too long
    if (response.status === 400 || response.status === 404) {
      throw new RouteError("No route found to this restaurant.");
    }
    throw new Error(`Routing service answered ${response.status}`);
  }

  const data: any = await response.json();
  const feature = data?.features?.[0];
  const line: Position[] | undefined = feature?.geometry?.coordinates;
  const summary = feature?.properties?.summary;
  if (!line?.length || !summary) {
    throw new RouteError("No route found to this restaurant.");
  }

  const route: Route = {
    distance: summary.distance ?? 0,
    duration: summary.duration ?? 0,
    line,
    steps: (feature.properties.segments ?? []).flatMap((segment: any) =>
      (segment.steps ?? []).map((step: any) => ({
        text: step.instruction,
        distance: step.distance,
        type: step.type,
        at: line[step.way_points?.[0] ?? 0],
      })),
    ),
  };

  // Full? Drop the oldest one
  if (kept.size >= MAX_KEPT) kept.delete(kept.keys().next().value!);
  kept.set(key, { route, until: Date.now() + KEEP_MS });
  return route;
};