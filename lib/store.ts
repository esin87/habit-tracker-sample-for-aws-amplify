import { DEFAULT_EMOJI, EMOJIS, MAX_HABITS, MAX_NAME_LENGTH } from "./constants";
import { addDays, isValidKey, weekKeys } from "./dates";
import { currentStreak } from "./streak";
import type { HabitRow } from "./types";

// Browser-only storage: everything lives in this browser's localStorage. No account, no server.
const KEY = "paper-habits:v1";
const HISTORY_DAYS = 400;

type Habit = { id: string; name: string; emoji: string };
export type Data = { habits: Habit[]; done: Record<string, string[]> };

const empty = (): Data => ({ habits: [], done: {} });

export function load(): Data {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (!raw || !Array.isArray(raw.habits)) return empty();
    const habits: Habit[] = raw.habits
      .filter((h: unknown): h is Habit => !!h && typeof (h as Habit).id === "string" && typeof (h as Habit).name === "string")
      .slice(0, MAX_HABITS)
      .map((h: Habit) => ({ id: h.id, name: h.name.slice(0, MAX_NAME_LENGTH), emoji: String(h.emoji ?? DEFAULT_EMOJI) }));
    const done: Record<string, string[]> = {};
    for (const h of habits) {
      const days = raw.done?.[h.id];
      done[h.id] = Array.isArray(days) ? days.filter(isValidKey) : [];
    }
    return { habits, done };
  } catch {
    return empty(); // corrupt or blocked storage: start with a blank planner
  }
}

export function save(data: Data, today: string) {
  const oldest = addDays(today, -HISTORY_DAYS);
  const done: Record<string, string[]> = {};
  for (const h of data.habits) done[h.id] = (data.done[h.id] ?? []).filter((d) => d >= oldest);
  try {
    localStorage.setItem(KEY, JSON.stringify({ habits: data.habits, done }));
  } catch {
    // Storage full or disabled (private mode): keep working in memory for this page.
  }
}

export const STORAGE_KEY = KEY;

export function addHabit(data: Data, name: string, emoji: string): Data {
  const clean = name.trim().slice(0, MAX_NAME_LENGTH);
  if (!clean || data.habits.length >= MAX_HABITS) return data;
  const e = (EMOJIS as readonly string[]).includes(emoji) ? emoji : DEFAULT_EMOJI;
  const id = crypto.randomUUID();
  return { habits: [...data.habits, { id, name: clean, emoji: e }], done: { ...data.done, [id]: [] } };
}

export function setDone(data: Data, id: string, day: string, on: boolean, today: string): Data {
  if (!isValidKey(day) || day > today || !weekKeys(today).includes(day)) return data;
  const rest = (data.done[id] ?? []).filter((d) => d !== day);
  return { ...data, done: { ...data.done, [id]: on ? [...rest, day] : rest } };
}

export function resetWeek(data: Data, today: string): Data {
  const week = weekKeys(today);
  const done = Object.fromEntries(Object.entries(data.done).map(([id, days]) => [id, days.filter((d) => !week.includes(d))]));
  return { ...data, done };
}

export function removeHabit(data: Data, id: string): Data {
  const done = { ...data.done };
  delete done[id];
  return { habits: data.habits.filter((h) => h.id !== id), done };
}

/** Rows for the board: this week's checks, plus the streak that ran up to Monday. */
export function rows(data: Data, today: string): HabitRow[] {
  const week = weekKeys(today);
  const monday = week[0];
  return data.habits.map((h) => {
    const all = new Set(data.done[h.id] ?? []);
    let prior = 0;
    for (let d = addDays(monday, -1); all.has(d); d = addDays(d, -1)) prior++;
    const completions = week.filter((d) => all.has(d));
    return { ...h, completions, prior, streak: currentStreak(completions, today, monday, prior) };
  });
}
