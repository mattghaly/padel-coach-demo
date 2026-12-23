"use client";
import { useState } from "react";
import { BACK, FRONT, MOVE } from "./charts";

const STATES: Record<string, { name: string; color: string }> = {
  A: { name: "Attacking position", color: FRONT },
  D: { name: "Defending position", color: BACK },
  "~": { name: "Transition", color: MOVE },
  ".": { name: "No reading", color: "#dfe7ef" },
};
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** The session from start to end; every block is 5 seconds. */
export function TimeStrip({ bar, seconds }: { bar: string; seconds: number }) {
  const [i, setI] = useState(0);
  const now = STATES[bar[Math.min(i, bar.length - 1)]];
  const at = Math.min(i, bar.length - 1) * 5;
  return (
    <div className="strip">
      <label htmlFor="strip">Move along the session to see the position at each moment</label>
      <svg viewBox={`0 0 ${bar.length} 8`} preserveAspectRatio="none" aria-hidden="true"
        onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); setI(Math.max(0, Math.min(bar.length - 1, Math.floor(((e.clientX - b.left) / b.width) * bar.length)))); }}>
        {[...bar].map((c, k) => <rect key={k} x={k} width="1.02" height="8" fill={STATES[c].color} />)}
        <rect x={Math.min(i, bar.length - 1)} width="1" height="8" fill="#10233a" />
      </svg>
      <input id="strip" type="range" min={0} max={bar.length - 1} value={Math.min(i, bar.length - 1)} onChange={(e) => setI(Number(e.target.value))} aria-valuetext={`${clock(at)}, ${now.name}`} />
      <p><strong>{clock(at)} to {clock(Math.min(at + 5, seconds))}</strong> {now.name}</p>
    </div>
  );
}
