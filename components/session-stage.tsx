"use client";
// The opening scene: GSAP replays the session on a 3D court. Scrolling lifts the camera until the court is a flat map.
import { useMemo, useRef, useState } from "react";
import { explain } from "@/lib/explanations";
import type { Week } from "@/lib/measures";
import { buildReplay, ZONE_IDS } from "@/lib/replay";
import { demoSessions, PLAYER_NAME } from "@/lib/sessions";
import { type Zone, ZONES, zoneInfo } from "@/lib/zones";
import { clock } from "./charts";
import { gsap, motionOK, Title, useGSAP } from "./motion";
import { Panel } from "./panel";
import { WeekPicker } from "./week-picker";

const RAMP = ["#cce3fd", "#b6d5f8", "#9dc8f7", "#84b9f3", "#6aabf1", "#519ced", "#338ced", "#257de0", "#2370cd", "#1b64be", "#1757ac", "#0f4a96", "#0e3d7e"];
const TOP = 30; // the same scale for every week, so weeks can be compared
const step = (pct: number) => Math.min(RAMP.length - 1, Math.floor((pct / TOP) * RAMP.length));
const LANES = ["far left", "left centre", "right centre", "far right"];
const TILT = 54;
const YAW = -16;
const REPLAY_S = 24;
const STATE = { ATTACK: "Attacking position", DEFEND: "Defending position", TRANSITION: "Changing halves" };

export function zoneName(z: Zone) {
  const i = zoneInfo(z);
  return `${i.row === "NET" ? "at the net" : i.row === "FWD" ? "forward zone" : "back half"}, ${LANES[Math.floor(i.x / 2.5)]}`;
}

export function SessionStage({ week }: { week: Week }) {
  const root = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const player = useRef<gsap.core.Tween | null>(null);
  const [playing, setPlaying] = useState(false);
  const [picked, setPicked] = useState<Zone | null>(null);
  const shown = picked ?? week.report.top_zones[0][0];
  const frames = useMemo(() => buildReplay(demoSessions.find((s) => s.id === week.id)!), [week.id]);
  const seconds = frames.length - 1;

  useGSAP(() => {
    const q = gsap.utils.selector(root);
    const blocks = q<HTMLElement>(".block");
    const labels = q<HTMLElement>(".block .share");
    const [me, mate] = [q<HTMLElement>(".me")[0], q<HTMLElement>(".mate")[0]];
    const [time, front, state] = [q(".live-time")[0], q(".live-front")[0], q(".live-state")[0]];
    const calm = !motionOK();
    const slide = (el: Element) => (["xPercent", "yPercent"] as const).map((p) => (calm ? (v: number) => gsap.set(el, { [p]: v }) : gsap.quickTo(el, p, { duration: 0.32, ease: "power2.out" })));
    const [meX, meY] = slide(me);
    const [mateX, mateY] = slide(mate);
    let last = -1;

    const draw = (t: number) => {
      const s = Math.min(seconds, Math.floor(t));
      if (s === last) return;
      last = s;
      const f = frames[s];
      const height = (z: Zone) => String(Math.max(0.012, Math.min(1, f.shares[ZONE_IDS.indexOf(z)] / TOP)));
      // While a player walks to another zone, stay above both zones so the feet never sink into the higher one.
      const stand = (who: "zone" | "partner") => String(Math.max(...frames.slice(Math.max(0, s - 8), s + 1).map((x) => Number(height(x[who] ?? f.zone)))));
      f.shares.forEach((v, i) => {
        const css = blocks[i].style;
        css.setProperty("--h", height(ZONE_IDS[i]));
        css.setProperty("--c", RAMP[step(v)]);
        css.setProperty("--ink", step(v) >= 7 ? "#fff" : "#0b1f52");
        labels[i].textContent = `${v.toFixed(1)}%`;
      });
      const a = zoneInfo(f.zone);
      const b = f.partner && zoneInfo(f.partner);
      const together = f.partner === f.zone ? 5 : 0; // stand side by side when both are in one zone
      meX(a.x * 10 - 50 - together);
      meY(50 - a.y * 10);
      me.style.setProperty("--h", stand("zone"));
      if (b) {
        mateX(b.x * 10 - 50 + together);
        mateY(50 - b.y * 10);
        mate.style.setProperty("--h", stand("partner"));
      }
      time.textContent = clock(s);
      front.textContent = `${f.front.toFixed(1)}%`;
      state.textContent = f.state ? STATE[f.state] : s ? "No reading" : "Ready";
      if (range.current) range.current.value = String(s);
    };

    const clockHand = { t: 0 };
    const run = gsap.to(clockHand, { t: seconds, duration: REPLAY_S, ease: "none", paused: true, onUpdate: () => draw(clockHand.t), onComplete: () => setPlaying(false) });
    player.current = run;
    const finish = () => { run.pause().progress(1); draw(seconds); setPlaying(false); };

    if (calm) {
      finish();
      gsap.set(q(".wall, .net3d, .spot"), { autoAlpha: 0 });
      return;
    }
    gsap.set(q(".tilt"), { rotationX: TILT, scale: 0.76, yPercent: -1, "--k": 1 });
    gsap.set(q(".yaw"), { rotation: YAW });
    gsap.set(q(".share, .net-name"), { autoAlpha: 0 });
    draw(0);

    const wide = window.matchMedia("(min-width: 901px)").matches;
    const camera = gsap.timeline({
      scrollTrigger: wide
        ? { trigger: q(".copy-map"), start: "top 95%", end: "top 25%", scrub: 0.6 }
        : { trigger: box.current, start: "top 48%", end: "top 20%", scrub: 0.6 },
    });
    camera.to(q(".tilt"), { rotationX: 0, scale: 1, yPercent: 0, "--k": 0, ease: "power1.inOut" }, 0).to(q(".yaw"), { rotation: 0, ease: "power1.inOut" }, 0)
      .to(q(".wall, .net3d, .spot"), { autoAlpha: 0, duration: 0.25 }, 0.25).to(q(".share, .net-name"), { autoAlpha: 1, duration: 0.2 }, 0.3);
    let flat = false;
    camera.eventCallback("onUpdate", () => {
      const now = camera.progress() > 0.5;
      if (now && !flat && run.progress() < 1) finish(); // the map always shows the whole session
      flat = now;
    });

    if (camera.scrollTrigger!.progress > 0.5) finish();
    else {
      gsap.from(q(".tilt"), { rotationX: 78, scale: 0.55, duration: 1.6, ease: "power3.out", delay: 0.2, immediateRender: false, overwrite: false });
      gsap.delayedCall(1.2, () => { if (run.progress() === 0) { run.play(); setPlaying(true); } });
    }
  }, { scope: root, dependencies: [week.id], revertOnUpdate: true });

  const toggle = () => {
    const run = player.current;
    if (!run) return;
    if (playing) run.pause();
    else if (run.progress() === 1) run.restart();
    else run.play();
    setPlaying(!playing);
  };

  return (
    <section className="stage" ref={root}>
      <div className="stage-in">
        <div className="copy">
          <div className="copy-play">
            <WeekPicker label="Choose a session" />
            <Title text={`Week ${week.week}, played back`} />
            <p>{seconds / 60} minutes of padel in {REPLAY_S} seconds. The higher a zone rises, the more time you spent in it.</p>
            <dl className="live">
              <div><dt>Front half so far</dt><dd className="live-front">{week.report.positional_attack_pct.toFixed(1)}%</dd></div>
              <div><dt>Time</dt><dd className="live-time">{clock(seconds)}</dd></div>
            </dl>
            <p className="live-state">Ready</p>
            <div className="controls">
              <button type="button" className="button" onClick={toggle}>{playing ? "Pause" : "Play the session"}</button>
              <input ref={range} type="range" min={0} max={seconds} defaultValue={seconds} aria-label="Time in the session, in seconds"
                onChange={(e) => { setPlaying(false); player.current?.pause().progress(Number(e.target.value) / seconds); }} />
            </div>
            <p className="who"><span><i className="is-me" />{PLAYER_NAME}</span><span><i className="is-mate" />Partner</span></p>
          </div>
          <div className="copy-map">
            <Panel title="Where you stood" explanation={explain(week.id, "map")}
              table={{ head: ["Zone", "Place", "Share"], rows: [...ZONE_IDS].sort((a, b) => week.zones[b] - week.zones[a]).map((z) => [z, zoneName(z), `${week.zones[z].toFixed(1)}%`]) }}>
              <p className="readout" aria-live="polite"><strong>{week.zones[shown].toFixed(1)}%</strong> of the time in {shown}, {zoneName(shown)}</p>
              <div className="scale" aria-hidden="true"><span>0%</span><i style={{ background: `linear-gradient(90deg, ${RAMP.join(",")})` }} /><span>{TOP}% or more</span></div>
              <p className="hint">Point at a zone or tap it to read it. Left and right are as you see them from the net, looking to the back glass. The system knows the zone, not the exact spot, so the players stand in the middle of a zone.</p>
            </Panel>
          </div>
        </div>
        <div className="court-col">
          <div className="court-box" ref={box}>
            <div className="tilt">
              <div className="yaw">
                <div className="floor" />
                {ZONE_IDS.map((z) => {
                  const [x0, x1, y0, y1] = ZONES[z];
                  const v = week.zones[z];
                  return (
                    <button key={z} type="button" className="block" aria-pressed={shown === z} aria-label={`${z}, ${zoneName(z)}: ${v.toFixed(1)}% of the time`}
                      style={{ left: `${x0 * 10 + 0.4}%`, top: `${100 - y1 * 10 + 0.4}%`, width: `${(x1 - x0) * 10 - 0.8}%`, height: `${(y1 - y0) * 10 - 0.8}%`, "--c": RAMP[step(v)], "--ink": step(v) >= 7 ? "#fff" : "#0b1f52" } as React.CSSProperties}
                      onMouseEnter={() => setPicked(z)} onFocus={() => setPicked(z)} onClick={() => setPicked(z)}>
                      <i className="f front" /><i className="f left" /><i className="f right" />
                      <span className="cap"><b className="share">{v.toFixed(1)}%</b><small>{z}</small></span>
                    </button>
                  );
                })}
                <div className="wall back" /><div className="wall side-l" /><div className="wall side-r" /><div className="net3d" />
                {["mate", "me"].map((who) => (
                  <div key={who} className={`spot ${who}`} aria-hidden="true">
                    <div className="stand">
                    <i className="disc" />
                    <svg className="figure" viewBox="0 0 40 80"><circle cx="20" cy="13" r="10" /><path d="M20 26c-9 0-13 5-13 13v14c0 3 5 3 5 0l1 23c0 4 6 4 6 0l1-15 1 15c0 4 6 4 6 0l1-23c0 3 5 3 5 0V39c0-8-4-13-13-13z" /></svg>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <span className="net-name">Net</span>
          </div>
        </div>
      </div>
    </section>
  );
}
