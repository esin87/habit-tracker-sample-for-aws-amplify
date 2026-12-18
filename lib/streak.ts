import { addDays } from "./dates";

/**
 * Consecutive completed days ending today (or yesterday, if today isn't done yet: the streak is
 * still alive). `weekDone` holds only this week's completions; `prior` is the streak that ended
 * the day before `weekStart`, so a run reaching back past Monday continues into it.
 */
export function currentStreak(weekDone: Iterable<string>, today: string, weekStart: string, prior: number): number {
  const done = new Set(weekDone);
  let cursor = done.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (cursor >= weekStart && done.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return cursor < weekStart ? streak + prior : streak;
}
