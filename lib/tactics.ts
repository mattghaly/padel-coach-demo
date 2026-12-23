// TypeScript version of the rules in tactics.py. The tests check that both give the same report.
import { mostCommon, pyRound } from "./python";
import { type Half, isZone, type Row, type Zone, zoneInfo } from "./zones";

export const SMOOTH_S = 3; // a second's zone = majority of the last 3 seconds
export const MIN_DWELL_S = 2; // a move to the other half counts only if the player stays at least 2 s
export const TRANSITION_S = 3; // the 3 s after an accepted move are labelled TRANSITION
export const PHASE_S = 30; // phases of play are judged over 30 s
export const ATTACK_PCT = 60; // at least 60% in the front half = attacking
export const DEFEND_PCT = 40; // at most 40% = defending, in between = mixed

export type State = "ATTACK" | "DEFEND" | "TRANSITION";
export type Direction = "GOING TO THE NET" | "RETREATING";
export type Sequence = (Zone | null)[]; // one zone (or no reading) per second
export type Session = { zone: Sequence; zone2?: Sequence };
export type Label =
  | { zone: Zone; half: Half; state: State; dir: Direction | null }
  | { zone: null; half: null; state: null; dir: null };
type Known = Extract<Label, { zone: Zone }>;

export type Phase = { from_s: number; to_s: number; attack_pct: number; label: string };
export type Report = {
  duration_s: number;
  zone_coverage_pct: number;
  verdict: string;
  positional_attack_pct: number;
  time_pct: Record<State, number>;
  row_pct: Record<Row, number>;
  avg_distance_from_net_m: number;
  net_approaches: number;
  retreats: number;
  switches_per_min: number;
  longest_attack_s: number;
  longest_defend_s: number;
  left_side_pct: number;
  middle_lanes_pct: number;
  top_zones: [Zone, number][];
  phases: Phase[];
  bar: string;
  team?: Record<string, number>;
  team_verdict?: string;
};

/** Reads the text of a file with the columns t,zone and optionally zone2. */
export function parseSession(csv: string): Session {
  const [head, ...lines] = csv.trim().split(/\r?\n/);
  const cols = head.split(",").map((c) => c.trim());
  const tCol = cols.indexOf("t");
  if (tCol < 0 || !cols.includes("zone") || !lines.length) throw new Error("The file needs the columns t,zone (and optionally zone2).");
  const rows = lines.map((l) => l.split(","));
  const times = rows.map((r) => Math.trunc(Number(r[tCol])));
  if (times.some((t) => !Number.isInteger(t) || t < 0)) throw new Error("Every row needs a time in seconds in column t.");
  const n = times.reduce((a, b) => Math.max(a, b), 0) + 1;
  const read = (col: string): Sequence => {
    const c = cols.indexOf(col);
    const per: Zone[][] = Array.from({ length: n }, () => []);
    rows.forEach((r, i) => {
      const z = r[c] ?? "";
      if (isZone(z)) per[times[i]].push(z);
    });
    return per.map((p) => (p.length ? mostCommon(p)[0][0] : null));
  };
  return { zone: read("zone"), ...(cols.includes("zone2") ? { zone2: read("zone2") } : {}) };
}

export function smooth(seq: Sequence): Sequence {
  return seq.map((now, i) => {
    if (!now) return null;
    const win = seq.slice(Math.max(0, i - SMOOTH_S + 1), i + 1).filter((z) => z !== null);
    return mostCommon(win)[0][0];
  });
}

export function labelPlayer(seq: Sequence) {
  const z = smooth(seq);
  const half = z.map((a) => (a ? zoneInfo(a).half : null));
  const labels: Label[] = [];
  const events: { t: number; dir: Direction }[] = [];
  let cur: Half | null = null;
  let lastSwitch: number | null = null;
  let direction: Direction | null = null;
  half.forEach((h, i) => {
    if (h !== null && cur === null) cur = h;
    else if (h !== null && h !== cur && i + MIN_DWELL_S <= half.length && half.slice(i, i + MIN_DWELL_S).every((x) => x === h)) {
      cur = h;
      lastSwitch = i;
      direction = h === "F" ? "GOING TO THE NET" : "RETREATING";
      events.push({ t: i, dir: direction });
    }
    const zone = z[i];
    if (cur === null || zone === null) {
      labels.push({ zone: null, half: null, state: null, dir: null });
      return;
    }
    const moving = lastSwitch !== null && i - lastSwitch < TRANSITION_S;
    labels.push({ zone, half: cur, state: moving ? "TRANSITION" : cur === "F" ? "ATTACK" : "DEFEND", dir: moving ? direction : null });
  });
  return { labels, events };
}

function longestRun(flags: boolean[]): number {
  let best = 0;
  let cur = 0;
  for (const f of flags) {
    cur = f ? cur + 1 : 0;
    best = Math.max(best, cur);
  }
  return best;
}

const isKnown = (l: Label): l is Known => l.zone !== null;
const count = <T>(items: readonly T[], test: (x: T) => boolean) => items.filter(test).length;

function timeline(labels: Label[], step = 5): string {
  const letter = { ATTACK: "A", DEFEND: "D", TRANSITION: "~" };
  let out = "";
  for (let i = 0; i < labels.length; i += step)
    out += mostCommon(labels.slice(i, i + step).map((l) => (l.state ? letter[l.state] : ".")))[0][0];
  return out;
}

export function analyse(session: Session): Report {
  const { labels, events } = labelPlayer(session.zone);
  const n = labels.length;
  const known = labels.filter(isKnown);
  const k = known.length;
  if (!k) throw new Error("No usable zone readings in this session.");
  const pct = (c: number) => pyRound((100 * c) / k, 1);
  const info = known.map((l) => zoneInfo(l.zone));
  const attack = pct(count(known, (l) => l.half === "F"));

  const phases: Phase[] = [];
  for (let s = 0; s < n; s += PHASE_S) {
    const w = labels.slice(s, s + PHASE_S).filter(isKnown);
    if (w.length < 5) continue;
    const a = (100 * count(w, (l) => l.half === "F")) / w.length;
    phases.push({
      from_s: s,
      to_s: Math.min(s + PHASE_S, n),
      attack_pct: pyRound(a),
      label: a >= ATTACK_PCT ? "ATTACKING phase" : a <= DEFEND_PCT ? "DEFENDING phase" : "MIXED phase",
    });
  }

  const report: Report = {
    duration_s: n,
    zone_coverage_pct: pyRound((100 * k) / n, 1),
    verdict:
      attack >= ATTACK_PCT ? "ATTACKING (net-dominant)"
      : attack <= DEFEND_PCT ? "DEFENDING (baseline-dominant)"
      : "MIXED / BALANCED (the player moves between net and baseline)",
    positional_attack_pct: attack,
    time_pct: {
      ATTACK: pct(count(known, (l) => l.state === "ATTACK")),
      DEFEND: pct(count(known, (l) => l.state === "DEFEND")),
      TRANSITION: pct(count(known, (l) => l.state === "TRANSITION")),
    },
    row_pct: {
      NET: pct(count(info, (i) => i.row === "NET")),
      FWD: pct(count(info, (i) => i.row === "FWD")),
      BACK: pct(count(info, (i) => i.row === "BACK")),
    },
    avg_distance_from_net_m: pyRound(info.reduce((sum, i) => sum + i.y, 0) / k, 2),
    net_approaches: count(events, (e) => e.dir === "GOING TO THE NET"),
    retreats: count(events, (e) => e.dir === "RETREATING"),
    switches_per_min: pyRound(events.length / (n / 60), 1),
    longest_attack_s: longestRun(labels.map((l) => l.half === "F")),
    longest_defend_s: longestRun(labels.map((l) => l.half === "B")),
    left_side_pct: pct(count(info, (i) => i.side === "LEFT")),
    middle_lanes_pct: pct(count(info, (i) => i.middle)),
    top_zones: mostCommon(known.map((l) => l.zone)).slice(0, 3).map(([z, c]) => [z, pct(c)]),
    phases,
    bar: timeline(labels),
  };

  if (session.zone2) {
    const l2 = labelPlayer(session.zone2).labels;
    const forms: ("ATTACK" | "DEFEND" | "SPLIT")[] = [];
    for (let i = 0; i < Math.min(n, l2.length); i++) {
      const a = labels[i].half;
      const b = l2[i].half;
      if (a && b) forms.push(a !== b ? "SPLIT" : a === "F" ? "ATTACK" : "DEFEND");
    }
    if (forms.length) {
      const names = {
        ATTACK: "ATTACK formation (both at the net)",
        DEFEND: "DEFEND formation (both back)",
        SPLIT: "SPLIT formation (one up, one back)",
      };
      const team: Record<string, number> = { seconds_with_both_players: forms.length };
      for (const [f, c] of mostCommon(forms)) team[names[f]] = pyRound((100 * c) / forms.length, 1);
      team.longest_split_s = longestRun(forms.map((f) => f === "SPLIT"));
      team.split_periods = count(forms.map((f, i) => f === "SPLIT" && forms[i - 1] !== "SPLIT"), Boolean);
      report.team = team;
      const total = (w: string) => count(forms, (f) => f === w);
      report.team_verdict = (["ATTACK", "DEFEND", "SPLIT"] as const).reduce((best, w) => (total(w) > total(best) ? w : best));
    }
  }
  return report;
}
