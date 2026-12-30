import { isOpenNow, parseTimeToMinutes } from "./validation";

const WEEKDAYS = [
  "Sundays",
  "Mondays",
  "Tuesdays",
  "Wednesdays",
  "Thursdays",
  "Fridays",
  "Saturdays",
];

type Hours = {
  openingTime?: string;
  closingTime?: string;
  closedWeekdays?: number[]; // 0 = Sunday
  closedDates?: string[]; // "YYYY-MM-DD"
};

export const toDateString = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;

/** Why the restaurant can't be booked on this day, or null if it's open. */
export const getClosedReason = (date: Date, r: Hours): string | null => {
  if (r.closedDates?.includes(toDateString(date))) {
    return "The restaurant is closed on this date.";
  }
  return r.closedWeekdays?.includes(date.getDay())
    ? `The restaurant is closed on ${WEEKDAYS[date.getDay()]}.`
    : null;
};

/** The first day from today that isn't closed. */
export const getNextOpenDay = (r: Hours, from = new Date()): Date => {
  const day = new Date(from);
  for (let i = 0; i < 120 && getClosedReason(day, r); i++) {
    day.setDate(day.getDate() + 1);
  }
  return day;
};

/** Open right now, including days off? null if the hours are missing. */
export const isRestaurantOpen = (r: Hours, now = new Date()) => {
  const open = isOpenNow(r.openingTime, r.closingTime, now);
  if (!open) return open;

  // At 1 AM a place that closes at 2 AM is still on the evening before
  const opening = parseTimeToMinutes(r.openingTime) ?? 0;
  const closing = parseTimeToMinutes(r.closingTime) ?? 0;
  const day = new Date(now);
  if (opening > closing && now.getHours() * 60 + now.getMinutes() < closing) {
    day.setDate(day.getDate() - 1);
  }
  return getClosedReason(day, r) === null;
};

/** Lines to show customers: weekly days off and the next few holidays. */
export const describeClosedDays = (r: Hours, now = new Date()): string[] => {
  const weekdays = [1, 2, 3, 4, 5, 6, 0]
    .filter((day) => r.closedWeekdays?.includes(day))
    .map((day) => WEEKDAYS[day]);
  const holidays = (r.closedDates ?? [])
    .filter((date) => date >= toDateString(now))
    .sort()
    .slice(0, 3)
    .map((date) => {
      const [year, month, day] = date.split("-").map(Number);
      return new Date(year, month - 1, day).toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
    });

  return [
    ...(weekdays.length ? [`Closed on ${weekdays.join(", ")}`] : []),
    ...holidays.map((date) => `Closed on ${date}`),
  ];
};
