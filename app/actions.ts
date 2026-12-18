"use server";

import { revalidatePath } from "next/cache";
import { DEFAULT_EMOJI, EMOJIS, MAX_NAME_LENGTH } from "@/lib/constants";
import { isValidKey, weekKeys } from "@/lib/dates";
import { userDb, userToday } from "@/lib/backend/server";

const ID_RE = /^\d{1,15}$/;

async function requireUser() {
  const ctx = await userDb();
  if (!ctx) throw new Error("You need to sign in first.");
  return ctx.db;
}

function report(op: string, error: { code?: string; message?: string } | null) {
  if (error) console.error(`[habits] ${op} failed`, error.code, error.message);
}

export async function addHabit(formData: FormData): Promise<void> {
  const name = String(formData.get("name") ?? "").trim().slice(0, MAX_NAME_LENGTH);
  const rawEmoji = String(formData.get("emoji") ?? "");
  const emoji = (EMOJIS as readonly string[]).includes(rawEmoji) ? rawEmoji : DEFAULT_EMOJI;
  if (!name) return;

  const db = await requireUser();
  // The insert policy enforces ownership and the 12-habit cap.
  const { error } = await db.from("habits").insert({ name, emoji });
  report("addHabit", error);
  revalidatePath("/");
}

/** Sets (done=true) or clears a day. Idempotent, so rapid double clicks can't desync. */
export async function setCompletion(habitId: string, date: string, done: boolean): Promise<void> {
  const today = await userToday();
  // Only days in the current week, up to and including today, are stampable.
  if (!ID_RE.test(habitId) || !isValidKey(date) || date > today || !weekKeys(today).includes(date)) return;

  const db = await requireUser();
  if (done) {
    const { error } = await db.from("completions").insert({ habit_id: Number(habitId), day: date });
    // Already stamped (a double click, or another tab) is fine: the backend reports it as a write conflict.
    if (error?.code !== "WRITE_CONFLICT" && error?.code !== "23505") report("setCompletion", error);
  } else {
    const { error } = await db.from("completions").delete().eq("habit_id", Number(habitId)).eq("day", date);
    report("clearCompletion", error);
  }
  revalidatePath("/");
}

export async function resetWeek(): Promise<void> {
  const week = weekKeys(await userToday());
  const db = await requireUser();
  const { error } = await db.from("completions").delete().gte("day", week[0]).lte("day", week[6]);
  report("resetWeek", error);
  revalidatePath("/");
}

export async function deleteHabit(habitId: string): Promise<void> {
  if (!ID_RE.test(habitId)) return;
  const db = await requireUser();
  // Completions go with it (on delete cascade).
  const { error } = await db.from("habits").delete().eq("id", Number(habitId));
  report("deleteHabit", error);
  revalidatePath("/");
}
