"use client";

import { useState } from "react";
import { Check, Flame, RotateCcw, X } from "lucide-react";
import { playPop } from "@/lib/sound";
import type { HabitRow, WeekDay } from "@/lib/types";
import { ProgressBar } from "./ProgressBar";

const GRID = "grid grid-cols-[minmax(9rem,1fr)_repeat(7,minmax(2.75rem,3.25rem))] gap-1.5 sm:gap-2";

type Props = {
  habits: HabitRow[];
  week: WeekDay[];
  today: string;
  onSet: (id: string, day: string, done: boolean) => void;
  onReset: () => void;
  onDelete: (id: string) => void;
};

export function HabitBoard({ habits: rows, week, today, onSet, onReset, onDelete }: Props) {
  // The most recently stamped cell; only it animates (so saved checks don't all stamp on load).
  const [stamped, setStamped] = useState<string | null>(null);

  const doneToday = rows.filter((h) => h.completions.includes(today)).length;

  function toggle(id: string, date: string, wasDone: boolean) {
    playPop(!wasDone);
    setStamped(wasDone ? null : `${id}:${date}`);
    onSet(id, date, !wasDone);
  }

  function reset() {
    if (!confirm("Clear every check for this week? Older history (and streaks before Monday) stay.")) return;
    onReset();
  }

  function remove(h: HabitRow) {
    if (!confirm(`Remove “${h.name}” and its history?`)) return;
    onDelete(h.id);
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
