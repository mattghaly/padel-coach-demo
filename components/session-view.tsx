"use client";
import Link from "next/link";
import { suggestions } from "@/lib/coach";
import { explain } from "@/lib/explanations";
import { LANE_NAMES, weekById, WEEKS } from "@/lib/measures";
import { PLAYER_NAME } from "@/lib/sessions";
import { useMemory } from "@/lib/store";
import { type Zone, ZONES } from "@/lib/zones";
import { AboutNumbers } from "./about-numbers";
import { AdviceItem } from "./advice";
import { BACK, Bars, FRONT, FWD, MOVE, NET } from "./charts";
import { CourtMap, zoneName } from "./court-map";
import { Panel } from "./panel";
import { TimeStrip } from "./time-strip";
import { WeekPicker } from "./week-picker";

const pct = (n: number) => `${n.toFixed(1)}%`;

export function SessionView() {
  const { weekId } = useMemory();
  const w = weekById(weekId) ?? WEEKS[0];
  const r = w.report;
  const verdict = r.verdict.startsWith("ATTACK") ? "Attacking" : r.verdict.startsWith("DEFEND") ? "Defending" : "Mixed";
  const verdictText = { Attacking: "Mostly near the net", Defending: "Mostly at the back", Mixed: "Moving between net and back" }[verdict];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Your session, week {w.week}</h1>
          <p>{PLAYER_NAME}, {r.duration_s / 60} minutes on one half of the court</p>
        </div>
        <WeekPicker label="Choose a session" />
      </div>

      <div className="session-grid">
        <Panel title="Where you stood" className="map-panel" explanation={explain(w.id, "map")}
          table={{ head: ["Zone", "Place", "Share of time"], rows: (Object.keys(ZONES) as Zone[]).sort((a, b) => w.zones[b] - w.zones[a]).map((z) => [z, zoneName(z), pct(w.zones[z])]) }}>
          <CourtMap week={w} />
        </Panel>

        <Panel title="The session in four numbers" className="headline" explanation={explain(w.id, "headline")}>
          <dl>
            <div className="verdict"><dt>By position, this session was</dt><dd>{verdict}<small>{verdictText}</small></dd></div>
            <div><dt>Time in the front half</dt><dd>{pct(r.positional_attack_pct)}<span className="meter" aria-hidden="true"><i style={{ width: `${r.positional_attack_pct}%` }} /></span></dd></div>
            <div><dt>Net approaches and retreats</dt><dd><span>{r.net_approaches}<small>forward</small></span> <span>{r.retreats}<small>back</small></span></dd></div>
            <div><dt>Longest stay</dt><dd><span>{r.longest_attack_s} s<small>in front</small></span> <span>{r.longest_defend_s} s<small>at the back</small></span></dd></div>
          </dl>
        </Panel>

        <Panel title="How close to the net" explanation={explain(w.id, "depth")}
          table={{ head: ["Depth", "Share of time"], rows: [["At the net (0 to 2.5 m)", pct(r.row_pct.NET)], ["Forward (2.5 to 5 m)", pct(r.row_pct.FWD)], ["Back (5 to 10 m)", pct(r.row_pct.BACK)]] }}>
          <Bars label="Share of time" max={80} data={[{ name: "At the net", value: r.row_pct.NET, color: NET }, { name: "Forward", value: r.row_pct.FWD, color: FWD }, { name: "Back", value: r.row_pct.BACK, color: BACK }]} />
          <p className="fact">Average distance from the net: <strong>{r.avg_distance_from_net_m} m</strong></p>
        </Panel>

        <Panel title="Which side and which lanes" explanation={explain(w.id, "side")}
          table={{ head: ["Part of the court", "Share of time"], rows: [...LANE_NAMES.map((n, i) => [n, pct(w.lanes[i])]), ["Left side in total", pct(r.left_side_pct)], ["Right side in total", pct(w.right_side_pct)], ["Middle lanes in total", pct(r.middle_lanes_pct)]] }}>
          <Bars label="Share of time" max={60} data={["Far left", "Left mid", "Right mid", "Far right"].map((name, i) => ({ name, value: w.lanes[i], color: FRONT }))} />
          <p className="fact">Left side <strong>{pct(r.left_side_pct)}</strong>, right side <strong>{pct(w.right_side_pct)}</strong>. Middle lanes <strong>{pct(r.middle_lanes_pct)}</strong>.</p>
        </Panel>

        <Panel title="Attacking, defending or changing" className="wide" explanation={explain(w.id, "time")}
          table={{ head: ["Position label", "Share of time"], rows: [["Attacking", pct(r.time_pct.ATTACK)], ["Defending", pct(r.time_pct.DEFEND)], ["Transition", pct(r.time_pct.TRANSITION)]] }}>
          <div className="two">
            <Bars label="Share of time" max={80} data={[{ name: "Attacking", value: r.time_pct.ATTACK, color: FRONT }, { name: "Defending", value: r.time_pct.DEFEND, color: BACK }, { name: "Transition", value: r.time_pct.TRANSITION, color: MOVE }]} />
            <TimeStrip bar={r.bar} seconds={r.duration_s} />
          </div>
        </Panel>
      </div>

      <section className="coach" aria-labelledby="coach-title">
        <div className="coach-head">
          <h2 id="coach-title">Coach&apos;s suggestions</h2>
          <p>Fixed rules found what stands out in week {w.week}. The advice comes from the <Link href="/library">checked library</Link>.</p>
        </div>
        <div className="suggestions" key={w.id}>
          {suggestions(w).map((s) => (
            <AdviceItem key={s.item} id={s.item} weekId={w.id}>
              <p className={`basis ${s.basis}`}>{s.basis === "numbers" ? "Based on your numbers" : "General coaching advice"}</p>
              <p className="why">{s.why}</p>
            </AdviceItem>
          ))}
        </div>
        <Link className="button" href="/chat">Ask the coach about week {w.week}</Link>
      </section>
      <AboutNumbers />
    </>
  );
}
