/** Accepts "9:00 AM", "11:45 PM", "09:00", "21:30". Returns minutes since midnight. */
export const parseTimeToMinutes = (value?: string): number | null => {
  if (!value) return null;
  const match = value.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return null;

  let hours = parseInt(match[1], 10);
  const minutes = match[2] ? parseInt(match[2], 10) : 0;
  const meridiem = match[3]?.toUpperCase();

  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  if (hours > 23 || minutes > 59) return null;

  return hours * 60 + minutes;
};


/** Is a restaurant open right now? null if its hours are missing. Handles closing after midnight. */
export const isOpenNow = (
  opening?: string,
  closing?: string,
  now = new Date(),
): boolean | null => {
  const open = parseTimeToMinutes(opening);
  const close = parseTimeToMinutes(closing);
  if (open === null || close === null) return null;
  if (open === close) return true; // open 24 hours

  const current = now.getHours() * 60 + now.getMinutes();
  return open < close
    ? current >= open && current < close
    : current >= open || current < close;
};

/** Trims names and removes repeats ("Lahore" and "lahore " count as one), sorted A to Z. */
export const uniqueNames = (names: (string | undefined)[]): string[] => {
  const found = new Map<string, string>();
  names.forEach((raw) => {
    const name = raw?.trim();
    if (name && !found.has(name.toLowerCase())) {
      found.set(name.toLowerCase(), name);
    }
  });
  return [...found.values()].sort((a, b) => a.localeCompare(b));
};