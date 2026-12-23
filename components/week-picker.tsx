"use client";
import { WEEKS } from "@/lib/measures";
import { update, useMemory } from "@/lib/store";

export function WeekPicker({ label }: { label: string }) {
  const { weekId } = useMemory();
  return (
    <div className="weeks" role="group" aria-label={label}>
      {WEEKS.map((w) => (
        <button key={w.id} type="button" aria-pressed={w.id === weekId} onClick={() => update(() => ({ weekId: w.id }))}>
          Week {w.week}
        </button>
      ))}
    </div>
  );
}
