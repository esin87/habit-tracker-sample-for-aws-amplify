"use client";

import { startTransition, useOptimistic, useState } from "react";
import { Check, Flame, RotateCcw, X } from "lucide-react";
import { deleteHabit, resetWeek, setCompletion } from "@/app/actions";
import { playPop } from "@/lib/sound";
import { currentStreak } from "@/lib/streak";
import type { HabitRow, WeekDay } from "@/lib/types";
import { ProgressBar } from "./ProgressBar";

type Action =
  | { type: "set"; id: string; date: string; done: boolean }
  | { type: "reset" }
  | { type: "delete"; id: string };

function reduce(state: HabitRow[], action: Action, today: string, week: string[]): HabitRow[] {
  const withStreak = (h: HabitRow, completions: string[]) => ({
    ...h,
    completions,
    streak: currentStreak(completions, today, week[0], h.prior),
  });
  switch (action.type) {
    case "set":
      return state.map((h) => {
        if (h.id !== action.id) return h;
        const rest = h.completions.filter((k) => k !== action.date);
        return withStreak(h, action.done ? [...rest, action.date] : rest);
      });
    case "reset":
      return state.map((h) => withStreak(h, h.completions.filter((k) => !week.includes(k))));
    case "delete":
      return state.filter((h) => h.id !== action.id);
  }
}

const GRID = "grid grid-cols-[minmax(9rem,1fr)_repeat(7,minmax(2.75rem,3.25rem))] gap-1.5 sm:gap-2";

export function HabitBoard({ habits, week, today }: { habits: HabitRow[]; week: WeekDay[]; today: string }) {
  const weekKeys = week.map((d) => d.key);
  const [rows, apply] = useOptimistic(habits, (s: HabitRow[], a: Action) => reduce(s, a, today, weekKeys));
  // The most recently stamped cell; only it animates (so SSR'd checks don't all stamp on load).
  const [stamped, setStamped] = useState<string | null>(null);

  const doneToday = rows.filter((h) => h.completions.includes(today)).length;

  function toggle(id: string, date: string, wasDone: boolean) {
    playPop(!wasDone);
    setStamped(wasDone ? null : `${id}:${date}`);
    startTransition(async () => {
      apply({ type: "set", id, date, done: !wasDone });
      await setCompletion(id, date, !wasDone);
    });
  }

  function reset() {
    if (!confirm("Clear every check for this week? Older history (and streaks before Monday) stay.")) return;
    startTransition(async () => {
      apply({ type: "reset" });
      await resetWeek();
    });
  }

  function remove(h: HabitRow) {
    if (!confirm(`Remove “${h.name}” and its history?`)) return;
    startTransition(async () => {
      apply({ type: "delete", id: h.id });
      await deleteHabit(h.id);
    });
  }

  return (
    <>
      <ProgressBar done={doneToday} total={rows.length} />

      <section className="border-2 border-zinc-900 bg-white p-3 shadow-[4px_4px_0px_#18181b] sm:p-5">
        {rows.length === 0 ? (
          <div className="hatched border-2 border-dashed border-zinc-400 px-6 py-14 text-center">
            <p className="font-display text-2xl italic">A fresh, blank page.</p>
            <p className="mt-2 text-sm text-zinc-500">Pencil in your first habit above.</p>
          </div>
        ) : (
          <div className="overflow-x-auto pb-1">
            <div className="min-w-max space-y-2">
              <div className={GRID}>
                <div />
                {week.map((d) => (
                  <div
                    key={d.key}
                    className={`flex flex-col items-center border-2 py-1 text-[11px] uppercase leading-tight ${
                      d.isToday ? "border-zinc-900 bg-amber-200 font-bold" : "border-transparent text-zinc-500"
                    }`}
                  >
                    <span>{d.label}</span>
                    <span className="text-sm tabular-nums">{d.date}</span>
                  </div>
                ))}
              </div>

              {rows.map((h) => (
                <div key={h.id} className={`${GRID} group items-center`}>
                  <div className="flex min-w-0 items-center gap-2 pr-2">
                    <span className="text-xl" aria-hidden>{h.emoji}</span>
                    <span className="truncate text-sm font-bold" title={h.name}>{h.name}</span>
                    <span
                      className={`ml-auto flex shrink-0 items-center gap-0.5 border-2 border-zinc-900 px-1.5 py-0.5 text-xs font-bold tabular-nums ${
                        h.streak > 0 ? "bg-orange-200" : "bg-zinc-100 text-zinc-400"
                      }`}
                      title={`${h.streak}-day streak`}
                    >
                      <Flame className={`size-3.5 ${h.streak > 0 ? "fill-orange-500 text-orange-600" : ""}`} />
                      {h.streak}
                    </span>
                    <button
                      type="button"
                      onClick={() => remove(h)}
                      aria-label={`Remove ${h.name}`}
                      className="shrink-0 text-zinc-400 opacity-0 transition-opacity hover:text-rose-600 focus:opacity-100 group-hover:opacity-100"
                    >
                      <X className="size-4" />
                    </button>
                  </div>

                  {week.map((d) => {
                    const done = h.completions.includes(d.key);
                    const cellId = `${h.id}:${d.key}`;
                    return (
                      <button
                        key={d.key}
                        type="button"
                        disabled={d.isFuture}
                        onClick={() => toggle(h.id, d.key, done)}
                        aria-pressed={done}
                        aria-label={`${h.name} on ${d.label} ${d.date}`}
                        className={`grid aspect-square place-items-center border-2 border-zinc-900 transition-[transform,box-shadow,background-color] duration-100 ${
                          d.isFuture
                            ? "hatched cursor-not-allowed border-zinc-300"
                            : done
                              ? "bg-emerald-300 shadow-[2px_2px_0px_#18181b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                              : `shadow-[3px_3px_0px_#18181b] hover:-translate-y-0.5 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none ${
                                  d.isToday ? "bg-amber-50" : "bg-[#FAF7F2]"
                                }`
                        }`}
                      >
                        {done && (
                          <Check
                            key={stamped === cellId ? "stamp" : "static"}
                            className={`size-6 text-zinc-900 ${stamped === cellId ? "animate-stamp" : ""}`}
                            strokeWidth={3.5}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}

        {rows.length > 0 && (
          <div className="mt-5 flex justify-end border-t-2 border-dashed border-zinc-300 pt-4">
            <button
              type="button"
              onClick={reset}
              className="flex items-center gap-1.5 border-2 border-zinc-900 bg-[#FAF7F2] px-3 py-1.5 text-xs font-bold uppercase tracking-wider shadow-[3px_3px_0px_#18181b] transition-transform hover:bg-rose-100 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
            >
              <RotateCcw className="size-3.5" /> Reset week
            </button>
          </div>
        )}
      </section>
    </>
  );
}
