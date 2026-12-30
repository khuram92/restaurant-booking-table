import { toDayStart, type CalendarDay } from "./bookingTime.js";

type Discount = {
  discountPercent?: number;
  discountWeekdays?: number[]; // 0 = Sunday, empty = every day
  discountUntil?: string; // "YYYY-MM-DD", empty = no end date
};

/** The food discount for a visit on this day. 0 means no discount. */
export const getDiscountPercent = (day: CalendarDay, r: Discount): number => {
  const date = toDayStart(day);
  if (r.discountUntil && date.toISOString().slice(0, 10) > r.discountUntil) {
    return 0;
  }
  if (
    r.discountWeekdays?.length &&
    !r.discountWeekdays.includes(date.getUTCDay())
  ) {
    return 0;
  }
  return r.discountPercent ?? 0;
};

/** Whole rupees, rounded the same way as in the app. */
export const applyDiscount = (subtotal: number, percent: number) => {
  const foodDiscount = Math.round((subtotal * percent) / 100);
  return { foodDiscount, foodTotal: subtotal - foodDiscount };
};