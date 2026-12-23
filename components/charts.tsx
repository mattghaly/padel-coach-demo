"use client";
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export const FRONT = "#257de0";
export const BACK = "#f47230";
export const MOVE = "#00b894";
export const NET = "#1757ac";
export const FWD = "#519ced";

const axis = { stroke: "#c9d5e1", tick: { fill: "#4b5f75", fontSize: 13 }, tickLine: false } as const;
const tip = { contentStyle: { border: "1px solid #c9d5e1", borderRadius: 4, color: "#10233a", fontSize: 14 }, itemStyle: { color: "#10233a" }, labelStyle: { fontWeight: 650 } } as const;
const legend = { iconSize: 10, formatter: (v: string) => <span style={{ color: "#10233a", fontSize: 14 }}>{v}</span>, wrapperStyle: { paddingTop: 6 } } as const;
const withUnit = (unit: string, digits: number) => (v: unknown) => (typeof v === "number" ? `${v.toFixed(digits)}${unit}` : String(v ?? ""));

/** Bars for one measure. Each bar has a fixed colour that means the same thing everywhere in the app. */
export function Bars({ data, label, max, height = 230 }: { data: { name: string; value: number; color: string }[]; label: string; max: number; height?: number }) {
  return (
    <div role="img" aria-label={`${label}: ${data.map((d) => `${d.name} ${d.value}%`).join(", ")}`}>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 22, right: 4, left: -14, bottom: 0 }} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke="#e3eaf1" />
          <XAxis dataKey="name" {...axis} interval={0} />
          <YAxis {...axis} axisLine={false} domain={[0, max]} tickFormatter={(v) => `${v}%`} />
          <Tooltip {...tip} cursor={{ fill: "#eef3f7" }} formatter={(v) => [withUnit("%", 1)(v), label]} />
          <Bar dataKey="value" barSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false}>
            {data.map((d) => <Cell key={d.name} fill={d.color} />)}
            <LabelList dataKey="value" position="top" formatter={withUnit("%", 1)} style={{ fill: "#10233a", fontSize: 14, fontWeight: 650 }} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export type Series = { key: string; name: string; color: string };
type Row = { week: string } & Record<string, string | number>;
type TrendProps = { data: Row[]; series: Series[]; unit: string; digits: number; label: string; domain?: [number, number] };

const describe = ({ data, series, unit, label }: TrendProps) =>
  `${label}. ${series.map((s) => `${s.name}: ${data.map((d) => `${d.week} ${d[s.key]}${unit}`).join(", ")}`).join(". ")}`;

export function Lines(p: TrendProps) {
  const { data, series, unit, digits, domain } = p;
  return (
    <div role="img" aria-label={describe(p)}>
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={data} margin={{ top: 24, right: 24, left: -8, bottom: 0 }} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke="#e3eaf1" />
          <XAxis dataKey="week" {...axis} padding={{ left: 18, right: 18 }} />
          <YAxis {...axis} axisLine={false} domain={domain ?? [0, "auto"]} tickFormatter={(v) => `${v}${unit}`} />
          <Tooltip {...tip} cursor={{ stroke: "#8fa3b8" }} formatter={(v, n) => [withUnit(unit, digits)(v), n]} />
          {series.length > 1 && <Legend {...legend} />}
          {series.map((s) => (
            <Line key={s.key} dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2} dot={{ r: 5, fill: s.color, stroke: "#fff", strokeWidth: 2 }} activeDot={{ r: 7, stroke: "#fff", strokeWidth: 2 }} isAnimationActive={false}>
              {series.length === 1 && <LabelList dataKey={s.key} position="top" offset={10} formatter={withUnit(unit, digits)} style={{ fill: "#10233a", fontSize: 13, fontWeight: 650 }} />}
            </Line>
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function GroupedBars(p: TrendProps) {
  const { data, series, unit, digits } = p;
  return (
    <div role="img" aria-label={describe(p)}>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={data} margin={{ top: 24, right: 8, left: -20, bottom: 0 }} barGap={2} accessibilityLayer={false}>
          <CartesianGrid vertical={false} stroke="#e3eaf1" />
          <XAxis dataKey="week" {...axis} />
          <YAxis {...axis} axisLine={false} allowDecimals={false} />
          <Tooltip {...tip} cursor={{ fill: "#eef3f7" }} formatter={(v, n) => [withUnit(unit, digits)(v), n]} />
          <Legend {...legend} />
          {series.map((s) => <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} maxBarSize={20} radius={[4, 4, 0, 0]} isAnimationActive={false} />)}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
