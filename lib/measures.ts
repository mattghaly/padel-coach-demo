// Everything the app shows and the coach may use, for one session.
import { pyRound } from "./python";
import { demoSessions } from "./sessions";
import { analyse, labelPlayer, type Report, type Session } from "./tactics";
import { type Zone, ZONES, zoneInfo } from "./zones";

export const LANE_NAMES = ["Far left", "Left centre", "Right centre", "Far right"] as const;

/** Share of time in all 12 zones and in the 4 lanes, counted the same way as top_zones in the report. */
export function shares(session: Session) {
  const known = labelPlayer(session.zone).labels.flatMap((l) => (l.zone ? [l.zone] : []));
  const pct = (test: (z: Zone) => boolean) => pyRound((100 * known.filter(test).length) / known.length, 1);
  const zones = Object.fromEntries((Object.keys(ZONES) as Zone[]).map((z) => [z, pct((k) => k === z)])) as Record<Zone, number>;
  const lanes = [0, 1, 2, 3].map((lane) => pct((z) => Math.floor(zoneInfo(z).x / 2.5) === lane));
  return { zones, lanes };
}

export type Week = { id: string; week: number; report: Report; zones: Record<Zone, number>; lanes: number[]; right_side_pct: number; wide_lanes_pct: number };

export const WEEKS: Week[] = demoSessions.map((s) => {
  const report = analyse(s);
  return {
    id: s.id,
    week: s.week,
    report,
    ...shares(s),
    right_side_pct: pyRound(100 - report.left_side_pct, 1),
    wide_lanes_pct: pyRound(100 - report.middle_lanes_pct, 1),
  };
});

export const weekById = (id: string) => WEEKS.find((w) => w.id === id);

export const TEAM_KEYS = {
  net: "ATTACK formation (both at the net)",
  back: "DEFEND formation (both back)",
  split: "SPLIT formation (one up, one back)",
} as const;
