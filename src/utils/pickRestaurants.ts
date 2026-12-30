import { isRestaurantOpen } from "./closedDays";
import { withDistance } from "./distance";
import type { Coordinates } from "./location";

type Rated = { rating?: number; reviewCount?: number };

// How many reviews it takes before a restaurant's own rating counts more than the average
const TRUSTED_REVIEWS = 5;

/** Best rated by the most people first. One 5-star review can't beat forty 4.8s. */
export const sortByPopular = <T extends Rated>(restaurants: T[]): T[] => {
  const reviews = (r: T) => r.reviewCount || 0;
  const total = restaurants.reduce((sum, r) => sum + reviews(r), 0);
  const average =
    restaurants.reduce((sum, r) => sum + (r.rating || 0) * reviews(r), 0) /
    (total || 1);

  // Restaurants without reviews go last
  const score = (r: T) =>
    reviews(r) === 0
      ? -1
      : ((r.rating || 0) * reviews(r) + average * TRUSTED_REVIEWS) /
        (reviews(r) + TRUSTED_REVIEWS);

  return [...restaurants].sort(
    (a, b) => score(b) - score(a) || reviews(b) - reviews(a),
  );
};

type Hours = Parameters<typeof isRestaurantOpen>[0];
type Place = Hours & { _id: string; latitude?: number; longitude?: number };

/**
 * A random restaurant. Open ones near the customer come first; if there are
 * none, any open one, then any nearby one, then any at all.
 */
export const pickSurprise = <T extends Place>(
  restaurants: T[],
  me: Coordinates | null,
  previousId: string | null,
  now = new Date(),
): T | null => {
  const isOpen = (r: T) => isRestaurantOpen(r, now) === true;
  const nearby = withDistance(restaurants, me, true);

  const choices =
    [nearby.filter(isOpen), restaurants.filter(isOpen), nearby, restaurants].find(
      (group) => group.length > 0,
    ) ?? [];

  // Don't show the same one twice in a row
  const others = choices.filter((r) => r._id !== previousId);
  const pool = others.length > 0 ? others : choices;
  return pool[Math.floor(Math.random() * pool.length)] ?? null;
};