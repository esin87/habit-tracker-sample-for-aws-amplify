"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Plus } from "lucide-react";
import { addHabit } from "@/app/actions";
import { EMOJIS, MAX_HABITS, MAX_NAME_LENGTH } from "@/lib/constants";

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="flex items-center gap-1.5 border-2 border-zinc-900 bg-zinc-900 px-4 py-2.5 text-sm font-bold uppercase tracking-wider text-[#FAF7F2] shadow-[4px_4px_0px_#f59e0b] transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Plus className="size-4" strokeWidth={3} />
      {pending ? "Adding…" : "Add"}
    </button>
  );
}

export function AddHabitBar({ habitCount }: { habitCount: number }) {
  const [emoji, setEmoji] = useState<string>(EMOJIS[0]);
  const full = habitCount >= MAX_HABITS;

  return (
    // React 19 resets uncontrolled fields after the action completes.
    <form
      action={addHabit}
      className="mb-8 border-2 border-zinc-900 bg-white p-4 shadow-[4px_4px_0px_#18181b]"
    >
      <input type="hidden" name="emoji" value={emoji} />
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="flex flex-1 items-center gap-2 border-2 border-zinc-900 bg-[#FAF7F2] px-3">
          <span className="text-xl" aria-hidden>{emoji}</span>
          <input
            name="name"
            required
            maxLength={MAX_NAME_LENGTH}
            autoComplete="off"
            disabled={full}
            placeholder={full ? `Planner full (${MAX_HABITS} habits max)` : "New habit, e.g. Drink water"}
            aria-label="Habit name"
            className="w-full bg-transparent py-2.5 text-sm outline-none placeholder:text-zinc-400"
          />
        </label>
        <SubmitButton disabled={full} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Habit emoji">
        {EMOJIS.map((e) => {
          const selected = e === emoji;
          return (
            <button
              key={e}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setEmoji(e)}
              className={`grid size-10 place-items-center border-2 border-zinc-900 text-lg transition-all active:scale-90 ${
                selected
                  ? "-translate-y-0.5 bg-amber-200 shadow-[3px_3px_0px_#18181b]"
                  : "bg-[#FAF7F2] hover:bg-amber-50"
              }`}
            >
              {e}
            </button>
          );
        })}
      </div>
    </form>
  );
}
