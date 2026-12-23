import Booking from "../models/Booking.js";
import type { IRestaurant } from "../models/Restaurant.js";
import { getBookingStart } from "./bookingTime.js";

// How long one booking keeps its seats
const DINING_MS = 2 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The most seats in use at any moment while a booking starting at `start` is dining. */
export const getSeatsTaken = async (
  restaurant: IRestaurant,
  start: Date,
  excludeBookingId?: unknown,
): Promise<number> => {
  const from = start.getTime();
  const to = from + DINING_MS;

  // Two days each side, so bookings around midnight are included
  const bookings = await Booking.find({
    restaurant: restaurant._id,
    date: { $gte: new Date(from - 2 * DAY_MS), $lte: new Date(to + 2 * DAY_MS) },
    status: { $in: ["pending", "confirmed"] },
  }).select("date time guests");

  const overlapping = bookings
    .filter((b) => String(b._id) !== String(excludeBookingId))
    .map((b) => ({
      guests: b.guests,
      start:
        getBookingStart(b.date, b.time, {
          opening: restaurant.openingTime,
          closing: restaurant.closingTime,
        })?.getTime() ?? NaN,
    }))
    .filter((b) => b.start < to && b.start + DINING_MS > from);

  // Seats in use only go up when a booking starts, so check those moments
  const moments = [from, ...overlapping.map((b) => b.start).filter((s) => s > from)];

  return Math.max(
    ...moments.map((moment) =>
      overlapping
        .filter((b) => b.start <= moment && b.start + DINING_MS > moment)
        .reduce((sum, b) => sum + b.guests, 0),
    ),
  );
};