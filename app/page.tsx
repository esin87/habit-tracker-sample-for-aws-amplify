import { Planner } from "@/components/Planner";

// Static shell; the planner loads this browser's habits from localStorage after it mounts.
export default function Page() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
      <Planner />
    </main>
  );
}
