import type { WeekDay } from "./types";

// Day keys are "YYYY-MM-DD". All arithmetic happens on UTC day numbers so DST never shifts a day.
const MS_PER_DAY = 86_400_000;
const KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const pad = (n: number) => String(n).padStart(2, "0");

/** Today's key in the browser's time zone. */
export function todayKey(now = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function dayNumber(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

function keyFromDayNumber(n: number): string {
  const d = new Date(n * MS_PER_DAY);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export function addDays(key: string, days: number): string {
  return keyFromDayNumber(dayNumber(key) + days);
}

export function isValidKey(key: unknown): key is string {
  return typeof key === "string" && KEY_RE.test(key) && keyFromDayNumber(dayNumber(key)) === key;
}

/** Monday → Sunday keys for the week containing `today`. */
export function weekKeys(today: string): string[] {
  const n = dayNumber(today);
  const dow = (new Date(n * MS_PER_DAY).getUTCDay() + 6) % 7; // Mon = 0
  return Array.from({ length: 7 }, (_, i) => keyFromDayNumber(n - dow + i));
}

export function buildWeek(today: string): { week: WeekDay[]; title: string } {
  const keys = weekKeys(today);
  const week = keys.map((key, i) => ({
    key,
    label: LABELS[i],
    date: Number(key.slice(8)),
    isToday: key === today,
    isFuture: key > today,
  }));
  const fmt = (k: string) =>
    new Date(dayNumber(k) * MS_PER_DAY).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
  return { week, title: `${fmt(keys[0])} – ${fmt(keys[6])}` };
}
