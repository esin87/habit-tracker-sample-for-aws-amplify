import { AddHabitBar } from "@/components/AddHabitBar";
import { AuthCard } from "@/components/AuthCard";
import { HabitBoard } from "@/components/HabitBoard";
import { SignOutButton } from "@/components/SignOutButton";
import { TimezoneSync } from "@/components/TimezoneSync";
import { backendConfig, userDb, userToday } from "@/lib/backend/server";
import { addDays, buildWeek } from "@/lib/dates";
import { currentStreak } from "@/lib/streak";
import type { HabitRow } from "@/lib/types";

// Reads cookies (session + time zone), so every request is rendered on the server, fully populated.
export default async function Page() {
  const today = await userToday();
  const { week, title } = buildWeek(today);
  const ctx = backendConfig() ? await userDb() : null;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
      <TimezoneSync />
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-zinc-500">Weekly planner</p>
          <h1 className="font-display text-4xl font-bold italic sm:text-5xl">Paper Habits</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="-rotate-2 border-2 border-zinc-900 bg-amber-200 px-3 py-1 text-sm font-bold shadow-[4px_4px_0px_#18181b]">
            {title}
          </span>
          {ctx && <SignOutButton label={ctx.user.name || ctx.user.email || "Signed in"} />}
        </div>
      </header>

      {!backendConfig() ? (
        <Notice>
          No backend configured. Set <code>AMPLIFY_BACKEND_URL</code> and{" "}
          <code>AMPLIFY_BACKEND_PUBLISHABLE_KEY</code> (Amplify injects both on deploy).
        </Notice>
      ) : !ctx ? (
        <AuthCard />
      ) : (
        <Planner db={ctx.db} today={today} week={week} />
      )}
    </main>
  );
}

async function Planner({
  db,
  today,
  week,
}: {
  db: NonNullable<Awaited<ReturnType<typeof userDb>>>["db"];
  today: string;
  week: ReturnType<typeof buildWeek>["week"];
}) {
  const monday = week[0].key;
  const [habits, completions, streaks] = await Promise.all([
    db.from("habits").select("id, name, emoji").order("created_at"),
    db.from("completions").select("habit_id, day").gte("day", monday).lte("day", week[6].key),
    db.rpc("streaks_ending", { p_day: addDays(monday, -1) }),
  ]);
  const failed = habits.error ?? completions.error ?? streaks.error;
  if (failed) {
    console.error("[habits] load failed", failed.code, failed.message);
    return <Notice>Couldn&apos;t load your planner just now. Refresh to try again.</Notice>;
  }

  const prior = new Map<string, number>(
    (streaks.data as { habit_id: number; streak: number }[]).map((s) => [String(s.habit_id), s.streak]),
  );
  const doneByHabit = new Map<string, string[]>();
  for (const c of completions.data as { habit_id: number; day: string }[]) {
    const id = String(c.habit_id);
    doneByHabit.set(id, [...(doneByHabit.get(id) ?? []), c.day]);
  }

  const rows: HabitRow[] = (habits.data as { id: number; name: string; emoji: string }[]).map((h) => {
    const id = String(h.id);
    const done = doneByHabit.get(id) ?? [];
    const p = prior.get(id) ?? 0;
    return { id, name: h.name, emoji: h.emoji, completions: done, prior: p, streak: currentStreak(done, today, monday, p) };
  });

  return (
    <>
      <AddHabitBar habitCount={rows.length} />
      <HabitBoard habits={rows} week={week} today={today} />
    </>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-2 border-zinc-900 bg-white p-6 text-sm shadow-[4px_4px_0px_#18181b]">{children}</div>
  );
}
