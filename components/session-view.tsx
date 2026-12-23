"use client";
import Link from "next/link";
import { useRef } from "react";
import { suggestions } from "@/lib/coach";
import { explain } from "@/lib/explanations";
import { LANE_NAMES, weekById, type Week, WEEKS } from "@/lib/measures";
import { useMemory } from "@/lib/store";
import { AboutNumbers } from "./about-numbers";
import { AdviceItem } from "./advice";
import { BACK, DistanceRuler, FRONT, FWD, Lanes, MOVE, NET, Rows, TimeStrip } from "./charts";
import { gsap, motionOK, Num, useGSAP } from "./motion";
import { Panel } from "./panel";
import { SessionStage } from "./session-stage";

const pct = (n: number) => `${n.toFixed(1)}%`;

export function SessionView() {
  const { weekId } = useMemory();
  const w = weekById(weekId) ?? WEEKS[0];
  const r = w.report;
  const verdict = r.verdict.startsWith("ATTACK") ? "Attacking" : r.verdict.startsWith("DEFEND") ? "Defending" : "Mixed";
  return (
    <>
      <SessionStage week={w} />

      <section className="band ball-band">
        <Panel title="The session in four numbers" explanation={explain(w.id, "headline")}>
          <dl className="four">
            <div><dt>By position, this session was</dt><dd>{verdict}</dd><dd className="sub">{{ Attacking: "mostly near the net", Defending: "mostly at the back", Mixed: "between net and back" }[verdict]}</dd></div>
            <div><dt>Time in the front half</dt><dd><Num value={r.positional_attack_pct} digits={1} />%</dd><dd className="sub">within 5 m of the net</dd></div>
            <div><dt>Net approaches</dt><dd><Num value={r.net_approaches} /></dd><dd className="sub">and <strong>{r.retreats}</strong> retreats (moves back)</dd></div>
            <div><dt>Longest stay in front</dt><dd><Num value={r.longest_attack_s} /> s</dd><dd className="sub">and <strong>{r.longest_defend_s} s</strong> at the back</dd></div>
          </dl>
        </Panel>
      </section>

      <section className="band charts-band">
        <Panel title="How close to the net" explanation={explain(w.id, "depth")}
          table={{ head: ["Depth", "Share of time"], rows: [["At the net (0 to 2.5 m)", pct(r.row_pct.NET)], ["Forward (2.5 to 5 m)", pct(r.row_pct.FWD)], ["Back (5 to 10 m)", pct(r.row_pct.BACK)]] }}>
          <Rows max={80} data={[{ name: "At the net", note: "0 to 2.5 m", value: r.row_pct.NET, color: NET }, { name: "Forward", note: "2.5 to 5 m", value: r.row_pct.FWD, color: FWD }, { name: "Back", note: "5 to 10 m", value: r.row_pct.BACK, color: BACK }]} />
          <DistanceRuler metres={r.avg_distance_from_net_m} />
        </Panel>
        <Panel title="Which side and which lanes" explanation={explain(w.id, "side")}
          table={{ head: ["Part of the court", "Share of time"], rows: [...LANE_NAMES.map((n, i) => [n, pct(w.lanes[i])]), ["Left side in total", pct(r.left_side_pct)], ["Right side in total", pct(w.right_side_pct)], ["Middle lanes in total", pct(r.middle_lanes_pct)]] }}>
          <Lanes values={w.lanes} names={["Far left", "Left mid", "Right mid", "Far right"]} />
          <p className="fact">Left side <strong>{pct(r.left_side_pct)}</strong>, right side <strong>{pct(w.right_side_pct)}</strong>, middle lanes <strong>{pct(r.middle_lanes_pct)}</strong></p>
        </Panel>
        <Panel title="Attacking, defending or changing" className="wide" explanation={explain(w.id, "time")}
          table={{ head: ["Position label", "Share of time"], rows: [["Attacking", pct(r.time_pct.ATTACK)], ["Defending", pct(r.time_pct.DEFEND)], ["Transition", pct(r.time_pct.TRANSITION)]] }}>
          <div className="two">
            <Rows max={80} data={[{ name: "Attacking", value: r.time_pct.ATTACK, color: FRONT }, { name: "Defending", value: r.time_pct.DEFEND, color: BACK }, { name: "Transition", value: r.time_pct.TRANSITION, color: MOVE }]} />
            <TimeStrip bar={r.bar} seconds={r.duration_s} />
          </div>
        </Panel>
      </section>

      <Suggestions week={w} />
      <section className="band about-band"><AboutNumbers /></section>
    </>
  );
}

/** The suggestions are dealt like cards from one pile. */
function Suggestions({ week }: { week: Week }) {
  const el = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (!motionOK()) return;
    const cards = gsap.utils.toArray<HTMLElement>(".advice", el.current);
    const home = el.current!.getBoundingClientRect();
    gsap.from(cards, {
      x: (_i, c: HTMLElement) => home.left + home.width / 2 - (c.getBoundingClientRect().left + c.offsetWidth / 2),
      y: (_i, c: HTMLElement) => home.top + 120 - c.getBoundingClientRect().top,
      rotation: (i) => (i % 2 ? 9 : -9) + i * 2, scale: 0.8, autoAlpha: 0, duration: 0.95, ease: "power3.out", stagger: 0.09, clearProps: "all",
      scrollTrigger: { trigger: el.current, start: "top 78%", once: true },
    });
  }, { scope: el, dependencies: [week.id], revertOnUpdate: true });
  return (
    <section className="band coach" aria-labelledby="coach-title">
      <h2 id="coach-title">Coach&apos;s suggestions</h2>
      <p>Fixed rules found what stands out in week {week.week}. The advice comes from the <Link href="/library">checked library</Link>.</p>
      <div className="suggestions" ref={el}>
        {suggestions(week).map((s) => (
          <AdviceItem key={`${week.id}${s.item}`} id={s.item} weekId={week.id}>
            <p className={`basis ${s.basis}`}>{s.basis === "numbers" ? "Based on your numbers" : "General coaching advice"}</p>
            <p className="why">{s.why}</p>
          </AdviceItem>
        ))}
      </div>
      <Link className="button" href="/chat">Ask the coach about week {week.week}</Link>
    </section>
  );
}
