import { router } from "expo-router";
import type { Booking } from "../api/bookingApi";
import { toDateString } from "./closedDays";

const getRestaurantId = (booking: Booking) =>
  typeof booking.restaurant === "object"
    ? booking.restaurant?._id
    : booking.restaurant;

/** Only for bookings that are over, and restaurants that still exist. */
export const canBookAgain = (booking: Booking, now = new Date()): boolean => {
  if (!getRestaurantId(booking)) return false;
  if (booking.status !== "pending" && booking.status !== "confirmed") {
    return true;
  }
  return toDateString(new Date(booking.date)) < toDateString(now);
};

/** Opens the booking form filled in like this booking. The customer picks the date. */
export const bookAgain = (booking: Booking) => {
  const restaurantId = getRestaurantId(booking);
  if (!restaurantId) return;

  const food = Object.fromEntries(
    (booking.items ?? []).map((item) => [item.menuItem, item.quantity]),
  );
  router.push({
    pathname: "/tableRequirements",
    params: {
      restaurantId,
      date: booking.date,
      time: booking.time,
      guests: String(booking.guests),
      seatingType: booking.seatingType,
      floor: booking.floor ?? "",
      request: booking.request ?? "",
      food: JSON.stringify(food),
    },
  });
};
