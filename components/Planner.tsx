"use client";

import { useCallback, useEffect, useState } from "react";
import { buildWeek, todayKey } from "@/lib/dates";
import * as store from "@/lib/store";
import { AddHabitBar } from "./AddHabitBar";
import { HabitBoard } from "./HabitBoard";

/** The whole planner runs in the browser; data stays in this browser's localStorage. */
export function Planner() {
  const [today, setToday] = useState<string | null>(null);
  const [data, setData] = useState<store.Data>({ habits: [], done: {} });

  // Read storage only after mount, so the server-rendered shell and the first client render match.
  useEffect(() => {
    const sync = () => {
      setToday(todayKey());
      setData(store.load());
    };
    sync();
    const onStorage = (e: StorageEvent) => e.key === store.STORAGE_KEY && sync(); // another tab changed it
    const onVisible = () => document.visibilityState === "visible" && setToday(todayKey()); // roll over at midnight
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", onVisible);
    const tick = setInterval(() => setToday(todayKey()), 60_000);
    return () => {
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(tick);
    };
  }, []);

  const update = useCallback(
    (fn: (d: store.Data, today: string) => store.Data) => {
      if (!today) return;
      setData((prev) => {
        const next = fn(prev, today);
        store.save(next, today);
        return next;
      });
    },
    [today],
  );

  if (!today) {
    return <Header title="" />;
  }

  const { week, title } = buildWeek(today);
  const rows = store.rows(data, today);

  return (
    <>
      <Header title={title} />
      <AddHabitBar habitCount={rows.length} onAdd={(name, emoji) => update((d) => store.addHabit(d, name, emoji))} />
      <HabitBoard
        habits={rows}
        week={week}
        today={today}
        onSet={(id, day, on) => update((d, t) => store.setDone(d, id, day, on, t))}
        onReset={() => update((d, t) => store.resetWeek(d, t))}
        onDelete={(id) => update((d) => store.removeHabit(d, id))}
      />
      <p className="mt-6 text-center text-xs text-zinc-500">
        Saved in this browser only. Clearing site data or switching browsers starts a fresh page.
      </p>
    </>
  );
}

function Header({ title }: { title: string }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs uppercase tracking-[0.3em] text-zinc-500">Weekly planner</p>
        <h1 className="font-display text-4xl font-bold italic sm:text-5xl">Paper Habits</h1>
      </div>
      {title && (
        <span className="-rotate-2 border-2 border-zinc-900 bg-amber-200 px-3 py-1 text-sm font-bold shadow-[4px_4px_0px_#18181b]">
          {title}
        </span>
      )}
    </header>
  );
}
