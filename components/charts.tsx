"use client";
// Charts drawn by hand and moved with GSAP. A colour always means the same thing: blue = front, orange = back, green = changing.
import { useLayoutEffect, useRef, useState } from "react";
import { gsap, motionOK, Num, useGSAP } from "./motion";

export const FRONT = "#257de0";
export const BACK = "#f47230";
export const MOVE = "#00b894";
export const NET = "#1757ac";
export const FWD = "#519ced";
export type Item = { name: string; value: number; color: string; note?: string };

/** Horizontal bars. They grow into view and slide to new lengths when the week changes. */
export function Rows({ data, max }: { data: Item[]; max: number }) {
  const el = useRef<HTMLUListElement>(null);
  const old = useRef<number[]>([]);
  useGSAP(() => {
    if (motionOK())
      gsap.utils.toArray<HTMLElement>(".bar i", el.current).forEach((bar, i) => {
        gsap.fromTo(bar, { width: `${old.current[i] ?? 0}%` }, { width: `${(100 * data[i].value) / max}%`, duration: 1.1, delay: i * 0.08, ease: "power3.out", scrollTrigger: { trigger: el.current, start: "top 88%", once: true } });
      });
    old.current = data.map((d) => (100 * d.value) / max);
  }, { dependencies: [data.map((d) => d.value).join()] });
  return (
    <ul className="rows" ref={el}>
      {data.map((d) => (
        <li key={d.name}>
          <span>{d.name}{d.note && <small>{d.note}</small>}</span>
          <strong><Num value={d.value} digits={1} />%</strong>
          <span className="bar" aria-hidden="true"><i style={{ width: `${(100 * d.value) / max}%`, background: d.color }} /></span>
        </li>
      ))}
    </ul>
  );
}

/** The four lanes of the court seen from above. Each lane fills up from the net. */
export function Lanes({ values, names }: { values: number[]; names: string[] }) {
  const MAX = 50;
  const el = useRef<HTMLDivElement>(null);
  const old = useRef<number[]>([]);
  useGSAP(() => {
    if (motionOK())
      gsap.utils.toArray<HTMLElement>("i", el.current).forEach((lane, i) => {
        gsap.fromTo(lane, { height: `${old.current[i] ?? 0}%` }, { height: `${(100 * values[i]) / MAX}%`, duration: 1.1, delay: i * 0.08, ease: "power3.out", scrollTrigger: { trigger: el.current, start: "top 85%", once: true } });
      });
    old.current = values.map((v) => (100 * v) / MAX);
  }, { dependencies: [values.join()] });
  return (
    <div className="lanes" ref={el} role="img" aria-label={values.map((v, i) => `${names[i]} ${v}%`).join(", ")}>
      {values.map((v, i) => (
        <div key={names[i]}>
          <i style={{ height: `${(100 * v) / MAX}%` }} />
          <strong><Num value={v} digits={1} />%</strong>
          <span>{names[i]}</span>
        </div>
      ))}
    </div>
  );
}

/** From the net to the back glass: a ball rolls to the average distance. */
export function DistanceRuler({ metres }: { metres: number }) {
  const ball = useRef<HTMLElement>(null);
  const old = useRef(0);
  useGSAP(() => {
    if (motionOK()) gsap.fromTo(ball.current, { left: `${old.current * 10}%`, rotation: 0 }, { left: `${metres * 10}%`, rotation: 540, duration: 1.5, ease: "power2.out", scrollTrigger: { trigger: ball.current, start: "top 92%", once: true } });
    old.current = metres;
  }, { dependencies: [metres] });
  return (
    <div className="ruler">
      <p>On average <strong>{metres} m</strong> from the net</p>
      <div aria-hidden="true"><b ref={ball} className="ball" style={{ left: `${metres * 10}%` }} /></div>
      <p aria-hidden="true"><span>Net</span><span>5 m</span><span>Back glass, 10 m</span></p>
    </div>
  );
}

export type Series = { key: string; name: string; color: string };
type TrendProps = { data: ({ week: string } & Record<string, string | number>)[]; series: Series[]; unit: string; digits: number; label: string; ticks: number[]; hero?: boolean; height?: number };
const text = (v: string | number, unit: string, digits: number) => `${Number(v).toFixed(digits)}${unit}`;

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  useLayoutEffect(() => {
    const box = new ResizeObserver(([e]) => setWidth(Math.max(260, Math.round(e.contentRect.width))));
    box.observe(ref.current!);
    return () => box.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Lines over the weeks. They draw themselves; in the large version a ball runs along the line. */
export function Lines({ data, series, unit, digits, label, ticks, hero, height = 260 }: TrendProps) {
  const [box, width] = useWidth();
  const [at, setAt] = useState<number | null>(null);
  const pad = { t: 34, r: 34, b: 34, l: hero ? 50 : 46 };
  const [lo, hi] = [ticks[0], ticks[ticks.length - 1]];
  const x = (i: number) => pad.l + 14 + (i * (width - pad.l - pad.r - 14)) / (data.length - 1);
  const y = (v: number) => pad.t + ((hi - v) * (height - pad.t - pad.b)) / (hi - lo);
  const path = (key: string) => data.map((d, i) => `${i ? "L" : "M"}${x(i)} ${y(Number(d[key]))}`).join("");
  const seen = useRef(false);
  useGSAP(() => {
    if (!motionOK() || seen.current) return;
    const tl = gsap.timeline({ scrollTrigger: { trigger: box.current, start: "top 82%", once: true }, onComplete: () => { seen.current = true; }, delay: hero ? 0.6 : 0 });
    const time = hero ? 2.2 : 1.3;
    tl.from(".line", { drawSVG: "0%", duration: time, ease: "power1.inOut" }, 0).from(".dot", { scale: 0, transformOrigin: "50% 50%", duration: 0.45, ease: "back.out(3)", stagger: { amount: time * 0.85 } }, 0.1).from(".val", { autoAlpha: 0, y: 8, duration: 0.3, stagger: { amount: time * 0.85 } }, 0.2);
    if (hero) tl.from(".runner", { motionPath: { path: ".line", align: ".line", alignOrigin: [0.5, 0.5], start: 1, end: 0 }, duration: time, ease: "power1.inOut" }, 0);
  }, { scope: box, dependencies: [width], revertOnUpdate: true });
  const end = data.length - 1;
  return (
    <div className={`chart ${hero ? "on-court" : ""}`} ref={box}>
      <svg viewBox={`0 0 ${width} ${height}`} height={height} role="img" aria-label={`${label}. ${series.map((s) => `${s.name}: ${data.map((d) => `${d.week} ${text(d[s.key], unit, digits)}`).join(", ")}`).join(". ")}`}
        onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - b.left) * width) / b.width; setAt(Math.max(0, Math.min(end, Math.round(((px - x(0)) / (x(end) - x(0))) * end)))); }} onPointerLeave={() => setAt(null)}>
        {ticks.map((t) => <g key={t}><line className="grid" x1={pad.l} x2={width - 8} y1={y(t)} y2={y(t)} /><text className="tick" x={pad.l - 8} y={y(t) + 4} textAnchor="end">{t}{unit}</text></g>)}
        {data.map((d, i) => <text key={d.week} className="tick" x={x(i)} y={height - 8} textAnchor="middle">{width < 420 ? d.week.replace("Week ", "W") : d.week}</text>)}
        {at !== null && <line className="cross" x1={x(at)} x2={x(at)} y1={pad.t - 8} y2={height - pad.b} />}
        {series.map((s) => <path key={s.key} className="line" d={path(s.key)} stroke={s.color} />)}
        {series.map((s) => data.map((d, i) => <circle key={`${s.key}${i}`} className="dot" cx={x(i)} cy={y(Number(d[s.key]))} r={at === i ? 7 : 5} fill={s.color} />))}
        {series.length === 1 && data.map((d, i) => <text key={i} className="val" x={x(i)} y={y(Number(d[series[0].key])) - (hero ? 20 : 13)} textAnchor="middle">{text(d[series[0].key], unit, digits)}</text>)}
        {hero && <g className="runner" transform={`translate(${x(end) - 11} ${y(Number(data[end][series[0].key])) - 11})`}><circle cx="11" cy="11" r="11" fill="#e3f04a" /><path d="M3.5 3.5c5 4 5 11 0 15M18.5 3.5c-5 4-5 11 0 15" fill="none" stroke="#fff" strokeWidth="1.6" /></g>}
      </svg>
      {at !== null && <Tip x={x(at) / width} head={data[at].week} rows={series.map((s) => [s, text(data[at][s.key], unit, digits)])} />}
      {series.length > 1 && <Legend series={series} />}
    </div>
  );
}

const Tip = ({ x, head, rows }: { x: number; head: string; rows: [Series, string][] }) => (
  <div className="tip" style={{ left: `${x * 100}%`, transform: `translateX(${x > 0.6 ? "calc(-100% - 12px)" : "12px"})` }}>
    <strong>{head}</strong>
    {rows.map(([s, v]) => <span key={s.key}><i style={{ background: s.color }} />{s.name} <b>{v}</b></span>)}
  </div>
);
const Legend = ({ series }: { series: Series[] }) => <p className="legend">{series.map((s) => <span key={s.key}><i style={{ background: s.color }} />{s.name}</span>)}</p>;

/** Two bars per week, with the value on top. */
export function Pairs({ data, series, label, max }: { data: TrendProps["data"]; series: Series[]; label: string; max: number }) {
  const el = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (motionOK()) gsap.from("i", { height: 0, duration: 0.9, ease: "back.out(1.4)", stagger: 0.05, scrollTrigger: { trigger: el.current, start: "top 82%", once: true } });
  }, { scope: el });
  return (
    <div className="chart">
      <div className="pairs" ref={el} role="img" aria-label={`${label}. ${data.map((d) => `${d.week}: ${series.map((s) => `${s.name} ${d[s.key]}`).join(", ")}`).join(". ")}`}>
        {data.map((d) => (
          <div key={d.week}>
            <span className="pair">{series.map((s) => <span key={s.key}><b>{d[s.key]}</b><i style={{ height: `${(150 * Number(d[s.key])) / max}px`, background: s.color }} /></span>)}</span>
            <span>{d.week}</span>
          </div>
        ))}
      </div>
      <Legend series={series} />
    </div>
  );
}

const STATES: Record<string, { name: string; color: string }> = {
  A: { name: "Attacking position", color: FRONT }, D: { name: "Defending position", color: BACK }, "~": { name: "Transition", color: MOVE }, ".": { name: "No reading", color: "#dfe7ef" },
};
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** The session from start to end; every block is 5 seconds. */
export function TimeStrip({ bar, seconds }: { bar: string; seconds: number }) {
  const [i, setI] = useState(0);
  const el = useRef<HTMLDivElement>(null);
  const k = Math.min(i, bar.length - 1);
  useGSAP(() => {
    if (motionOK()) gsap.from("svg rect:not(.cursor)", { scaleY: 0, transformOrigin: "50% 100%", duration: 0.5, ease: "power3.out", stagger: { amount: 0.9 }, scrollTrigger: { trigger: el.current, start: "top 90%", once: true } });
  }, { scope: el, dependencies: [bar], revertOnUpdate: true });
  return (
    <div className="strip" ref={el}>
      <label htmlFor="strip">The session from start to end. Move along it to see each moment.</label>
      <svg viewBox={`0 0 ${bar.length} 8`} preserveAspectRatio="none" aria-hidden="true"
        onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); setI(Math.max(0, Math.min(bar.length - 1, Math.floor(((e.clientX - b.left) / b.width) * bar.length)))); }}>
        {[...bar].map((c, n) => <rect key={n} x={n} width="1.02" height="8" fill={STATES[c].color} />)}
        <rect className="cursor" x={k} width="1" height="8" fill="#0b1f52" />
      </svg>
      <input id="strip" type="range" min={0} max={bar.length - 1} value={k} onChange={(e) => setI(Number(e.target.value))} aria-valuetext={`${clock(k * 5)}, ${STATES[bar[k]].name}`} />
      <p><strong>{clock(k * 5)} to {clock(Math.min(k * 5 + 5, seconds))}</strong> {STATES[bar[k]].name}</p>
    </div>
  );
}
