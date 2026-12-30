import { toDateString } from "./closedDays";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export type Discount = {
  discountPercent?: number; // 0 = no discount
  discountWeekdays?: number[]; // 0 = Sunday, empty = every day
  discountUntil?: string; // "YYYY-MM-DD", empty = no end date
};

/** The food discount for a visit on this day. 0 means no discount. */
export const getDiscountPercent = (date: Date, r: Discount): number => {
  if (r.discountUntil && toDateString(date) > r.discountUntil) return 0;
  if (
    r.discountWeekdays?.length &&
    !r.discountWeekdays.includes(date.getDay())
  ) {
    return 0;
  }
  return r.discountPercent ?? 0;
};

/** Does the restaurant have a discount that hasn't ended? */
export const hasDiscount = (r: Discount, now = new Date()): boolean =>
  (r.discountPercent ?? 0) > 0 &&
  (!r.discountUntil || r.discountUntil >= toDateString(now));

export const formatDay = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

/** "20% off food on Mon, Tue until Jan 31, 2027". null if there is no discount. */
export const describeDiscount = (
  r: Discount,
  now = new Date(),
): string | null => {
  if (!hasDiscount(r, now)) return null;
  const days = [1, 2, 3, 4, 5, 6, 0]
    .filter((day) => r.discountWeekdays?.includes(day))
    .map((day) => DAY_NAMES[day]);

  return (
    `${r.discountPercent}% off food ` +
    (days.length ? `on ${days.join(", ")}` : "every day") +
    (r.discountUntil ? ` until ${formatDay(r.discountUntil)}` : "")
  );
};