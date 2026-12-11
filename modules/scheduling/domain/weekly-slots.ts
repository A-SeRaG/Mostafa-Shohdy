// Weekly recurring slots (e.g. "every Monday 17:30 for 35 minutes") and overlap checks.
// Times are minutes from Sunday 00:00 in the slot's timezone. All phase-1 slots use Africa/Cairo.

export type WeeklySlot = {
  weekday: number; // 0 = Sunday … 6 = Saturday
  startTime: string; // "HH:MM"
  durationMinutes: number;
};

const WEEK = 7 * 24 * 60;

export function parseTime(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(hhmm.trim());
  if (!m) throw new Error(`Invalid time: ${hhmm}`);
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) throw new Error(`Invalid time: ${hhmm}`);
  return h * 60 + min;
}

/** Interval in minutes-of-week. End may exceed one week when a slot crosses Saturday midnight. */
export function toInterval(slot: WeeklySlot): [number, number] {
  if (slot.weekday < 0 || slot.weekday > 6) throw new Error("Invalid weekday");
  const start = slot.weekday * 24 * 60 + parseTime(slot.startTime);
  return [start, start + slot.durationMinutes];
}

/** Two half-open intervals [a1,a2) and [b1,b2) overlap when a1 < b2 && b1 < a2. Handles week wrap-around. */
export function slotsOverlap(a: WeeklySlot, b: WeeklySlot): boolean {
  const [a1, a2] = toInterval(a);
  const [b1, b2] = toInterval(b);
  for (const shift of [-WEEK, 0, WEEK]) {
    if (a1 < b2 + shift && b1 + shift < a2) return true;
  }
  return false;
}

/**
 * Returns the first pair of conflicting slots, or null.
 * Sorting by start then a single sweep is O(n log n); n is tiny here, so a pairwise check stays readable.
 */
export function findConflict(
  candidate: WeeklySlot[],
  existing: WeeklySlot[],
): [WeeklySlot, WeeklySlot] | null {
  const all = [...candidate];
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      if (slotsOverlap(all[i], all[j])) return [all[i], all[j]];
    }
    for (const e of existing) {
      if (slotsOverlap(all[i], e)) return [all[i], e];
    }
  }
  return null;
}
