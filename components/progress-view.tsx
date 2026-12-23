"use client";
import Link from "next/link";
import { explainProgress } from "@/lib/explanations";
import { libraryItem } from "@/lib/library";
import { weekById, WEEKS } from "@/lib/measures";
import { forgetEverything, toggleFocus, useMemory } from "@/lib/store";
import { AboutNumbers } from "./about-numbers";
import { BACK, FRONT, GroupedBars, Lines, MOVE, type Series } from "./charts";
import { Panel } from "./panel";

const rows = WEEKS.map(({ week, report: r }) => ({
  week: `Week ${week}`, front: r.positional_attack_pct, approaches: r.net_approaches, retreats: r.retreats, stayFront: r.longest_attack_s, stayBack: r.longest_defend_s,
  distance: r.avg_distance_from_net_m, attack: r.time_pct.ATTACK, defend: r.time_pct.DEFEND, move: r.time_pct.TRANSITION, left: r.left_side_pct, middle: r.middle_lanes_pct,
}));
type Key = Exclude<keyof (typeof rows)[number], "week">;
const table = (series: { key: string; name: string }[], unit: string, digits: number) => ({
  head: ["Week", ...series.map((s) => s.name)],
  rows: rows.map((r) => [r.week, ...series.map((s) => `${r[s.key as Key].toFixed(digits)}${unit}`)]),
});
const S = {
  front: [{ key: "front", name: "Front half", color: FRONT }],
  moves: [{ key: "approaches", name: "Net approaches", color: FRONT }, { key: "retreats", name: "Retreats", color: BACK }],
  stays: [{ key: "stayFront", name: "In front", color: FRONT }, { key: "stayBack", name: "At the back", color: BACK }],
  distance: [{ key: "distance", name: "Average distance", color: FRONT }],
  labels: [{ key: "attack", name: "Attacking", color: FRONT }, { key: "defend", name: "Defending", color: BACK }, { key: "move", name: "Transition", color: MOVE }],
} satisfies Record<string, Series[]>;

export function ProgressView() {
  const { focus } = useMemory();
  const first = rows[0];
  const last = rows[rows.length - 1];
  return (
    <>
      <div className="page-head">
        <div>
          <h1>From {first.front}% to {last.front}% in the front half</h1>
          <p>The same measures over {rows.length} weekly sessions. The sessions are invented, and the trend was chosen for this demo.</p>
        </div>
      </div>
      <div className="progress-grid">
        <Panel title="Time in the front half" className="wide" explanation={explainProgress("front")} table={table(S.front, "%", 1)}>
          <Lines data={rows} series={S.front} unit="%" digits={1} label="Time in the front half" domain={[0, 100]} />
        </Panel>
        <Panel title="Net approaches and retreats" explanation={explainProgress("moves")} table={table(S.moves, "", 0)}>
          <GroupedBars data={rows} series={S.moves} unit="" digits={0} label="Net approaches and retreats" />
        </Panel>
        <Panel title="Longest stay in each half" explanation={explainProgress("stays")} table={table(S.stays, " s", 0)}>
          <Lines data={rows} series={S.stays} unit=" s" digits={0} label="Longest stay in each half" />
        </Panel>
        <Panel title="Average distance from the net" explanation={explainProgress("distance")} table={table(S.distance, " m", 2)}>
          <Lines data={rows} series={S.distance} unit=" m" digits={2} label="Average distance from the net" domain={[0, 8]} />
        </Panel>
        <Panel title="Attacking, defending or changing" explanation={explainProgress("labels")} table={table([...S.labels, { key: "left", name: "Left side" }, { key: "middle", name: "Middle lanes" }], "%", 1)}>
          <Lines data={rows} series={S.labels} unit="%" digits={1} label="Time by position label" />
        </Panel>
      </div>
      <section className="focus" aria-labelledby="focus-title">
        <h2 id="focus-title">My list</h2>
        {focus.length ? (
          <ul>
            {focus.map((f) => (
              <li key={f.item}>
                <span><strong>{libraryItem(f.item)?.title}</strong> added in week {weekById(f.weekId)?.week}</span>
                <button type="button" className="quiet" onClick={() => toggleFocus(f.item, f.weekId)}>Remove</button>
              </li>
            ))}
          </ul>
        ) : (
          <p>Your list is empty. Press &quot;Add to my list&quot; on a suggestion on the <Link href="/">session page</Link>, and the coach will remember what you are working on.</p>
        )}
        <p className="hint">Your list and your chats are saved only in this browser. <button type="button" className="link" onClick={() => { if (confirm("Delete your list and all chats saved in this browser?")) forgetEverything(); }}>Delete them</button></p>
      </section>
      <AboutNumbers />
    </>
  );
}
