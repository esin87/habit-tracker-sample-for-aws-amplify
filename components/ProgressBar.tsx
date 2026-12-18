"use client";

import { useEffect, useRef } from "react";

async function celebrate() {
  const confetti = (await import("canvas-confetti")).default;
  const colors = ["#18181b", "#f59e0b", "#fb7185", "#34d399", "#FAF7F2"];
  confetti({ particleCount: 110, spread: 75, startVelocity: 42, origin: { y: 0.25 }, colors });
  setTimeout(() => confetti({ particleCount: 60, angle: 60, spread: 60, origin: { x: 0, y: 0.4 }, colors }), 150);
  setTimeout(() => confetti({ particleCount: 60, angle: 120, spread: 60, origin: { x: 1, y: 0.4 }, colors }), 300);
}

export function ProgressBar({ done, total }: { done: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  // Seeded with the SSR value so an already-complete day doesn't re-celebrate on load.
  const prev = useRef(pct);

  useEffect(() => {
    if (pct === 100 && prev.current < 100) void celebrate();
    prev.current = pct;
  }, [pct]);

  return (
    <section className="mb-6 border-2 border-zinc-900 bg-white p-4 shadow-[4px_4px_0px_#18181b]">
      <div className="mb-2 flex items-baseline justify-between text-sm">
        <span className="font-bold uppercase tracking-wider">Today&apos;s progress</span>
        <span className="tabular-nums">
          {done}/{total} · <strong>{pct}%</strong>
        </span>
      </div>
      <div
        className="h-5 border-2 border-zinc-900 bg-[#FAF7F2]"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full border-r-2 border-zinc-900 transition-[width] duration-300 ease-out ${
            pct === 100 ? "bg-emerald-400" : "bg-amber-400"
          } ${pct === 0 ? "border-r-0" : ""}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </section>
  );
}
