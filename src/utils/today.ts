import type { Booking } from "../api/bookingApi";
import { parseTimeToMinutes } from "./validation";

type Hours = { openingTime?: string; closingTime?: string };

const isOvernight = (r: Hours) => {
  const opening = parseTimeToMinutes(r.openingTime);
  const closing = parseTimeToMinutes(r.closingTime);
  return opening !== null && closing !== null && opening > closing;
};

// After this, a new day has started, whatever the opening hours say
const LATEST_NIGHT_END = 6 * 60; // 6 AM

/** The day the restaurant is working. At 1 AM, a place open until 2 AM is still on yesterday. */
export const getWorkingDay = (r: Hours, now = new Date()): Date => {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const minutes = now.getHours() * 60 + now.getMinutes();
  const nightEnds = Math.min(
    parseTimeToMinutes(r.closingTime) ?? 0,
    LATEST_NIGHT_END,
  );
  if (isOvernight(r) && minutes < nightEnds) {
    day.setDate(day.getDate() - 1);
  }
  return day;
};

/** Earliest first. After-midnight bookings come at the end of the evening. */
export const sortByTime = (bookings: Booking[], r: Hours): Booking[] => {
  const opening = parseTimeToMinutes(r.openingTime) ?? 0;
  const position = (b: Booking) => {
    const time = parseTimeToMinutes(b.time) ?? 0;
    return isOvernight(r) && time < opening ? time + 24 * 60 : time;
  };
  return [...bookings].sort((a, b) => position(a) - position(b));
};

export type DishTotal = {
  id: string;
  name: string;
  image?: string;
  confirmed: number;
  pending: number;
};

/** How many of each dish to prepare. Finished bookings are already served. */
export const getDishTotals = (bookings: Booking[]): DishTotal[] => {
  const totals = new Map<string, DishTotal>();
  bookings.forEach((booking) => {
    if (booking.status !== "confirmed" && booking.status !== "pending") return;
    const status = booking.status;
    booking.items?.forEach((item) => {
      const total = totals.get(item.menuItem) ?? {
        id: item.menuItem,
        name: item.name,
        image: item.image,
        confirmed: 0,
        pending: 0,
      };
      total[status] += item.quantity;
      totals.set(item.menuItem, total);
    });
  });
  return [...totals.values()].sort(
    (a, b) =>
      b.confirmed - a.confirmed ||
      b.pending - a.pending ||
      a.name.localeCompare(b.name),
  );
};
