// Every number in a coach reply must come from the reports. This file finds the numbers that do not.
import { TEAM_KEYS, type Week } from "./measures";
import { pyRound } from "./python";

type Unit = "pct" | "s" | "m" | "min" | "points" | "approaches" | "retreats" | "zones" | "sessions" | "count";
export type Allowed = Record<Unit, Set<number>>;

/** Changes between two weeks. The rules calculate them, so the model never has to. */
export function changes(from: Week, to: Week) {
  const a = from.report;
  const b = to.report;
  return {
    from_week: from.week,
    to_week: to.week,
    front_half_change_points: pyRound(Math.abs(b.positional_attack_pct - a.positional_attack_pct), 1),
    front_half_direction: b.positional_attack_pct > a.positional_attack_pct ? "more" : b.positional_attack_pct < a.positional_attack_pct ? "less" : "same",
    distance_change_m: pyRound(Math.abs(b.avg_distance_from_net_m - a.avg_distance_from_net_m), 2),
    distance_direction: b.avg_distance_from_net_m < a.avg_distance_from_net_m ? "closer to the net" : "further from the net",
  };
}

/** All changes the coach may mention for a list of weeks (oldest first): week to week, and first to last. */
export function allChanges(weeks: Week[]) {
  const steps = weeks.slice(1).map((w, i) => changes(weeks[i], w));
  return weeks.length > 2 ? [...steps, changes(weeks[0], weeks[weeks.length - 1])] : steps;
}

export function allowedNumbers(weeks: Week[]): Allowed {
  const a: Allowed = {
    pct: new Set([85, 97.7]), // zone and front/back accuracy, from "About these numbers"
    s: new Set([2, 3, 5]), // the rules: 2 s to count a move, 3 s of transition, 5 s per timeline step
    m: new Set([2.5, 5, 10]), // court geometry
    min: new Set(), points: new Set(), approaches: new Set(), retreats: new Set(),
    zones: new Set([3, 12]), sessions: new Set(), count: new Set(),
  };
  weeks.forEach((w, i) => {
    const r = w.report;
    const t = r.team ?? {};
    for (const v of [r.zone_coverage_pct, r.positional_attack_pct, ...Object.values(r.time_pct), ...Object.values(r.row_pct), r.left_side_pct, r.middle_lanes_pct,
      w.right_side_pct, w.wide_lanes_pct, ...Object.values(w.zones), ...w.lanes, ...Object.values(TEAM_KEYS).flatMap((k) => (k in t ? [t[k]] : []))]) a.pct.add(v);
    for (const v of [r.duration_s, r.longest_attack_s, r.longest_defend_s, t.longest_split_s, t.seconds_with_both_players]) if (v !== undefined) a.s.add(v);
    a.m.add(r.avg_distance_from_net_m);
    a.min.add(r.duration_s / 60);
    a.approaches.add(r.net_approaches);
    a.retreats.add(r.retreats);
    a.sessions.add(i + 1);
    for (const v of [r.net_approaches, r.retreats, r.switches_per_min, t.split_periods]) if (v !== undefined) a.count.add(v);
  });
  for (const c of allChanges(weeks)) {
    a.points.add(c.front_half_change_points);
    a.m.add(c.distance_change_m);
  }
  return a;
}

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const UNIT = String.raw`percentage points?|points?|%|percent|per cent|seconds?|secs?|s|metres?|meters?|m|minutes?|mins?|(?:net )?approach(?:es)?|retreats?|zones?|weeks?|sessions?|times`;
const WORDS = new RegExp(String.raw`\b(?:(${TENS.join("|")})(?:[- ](${ONES.slice(1, 10).join("|")}))?|(${ONES.join("|")})|(?:a |one )?(hundred))(?=[- ]+(?:more |net )?(?:${UNIT})(?![a-z]))`, "gi");
const NUMBER = new RegExp(String.raw`(\d+(?:[.,]\d+)*)(?:[- ]*(${UNIT})(?![a-z]))?`, "gi");
const VAGUE = /\b(twice|doubled?|doubling|tripled?|two[- ]thirds|three[- ]quarters|(?:a|one) (?:third|quarter|fifth) (?:of|more|less))\b/gi;

function unitOf(u: string | undefined): Unit | null {
  if (!u) return null;
  const x = u.toLowerCase();
  if (/point/.test(x)) return "points";
  if (/^(%|per ?cent)/.test(x)) return "pct";
  if (/^(s|secs?|seconds?)$/.test(x)) return "s";
  if (/^min/.test(x)) return "min";
  if (/^m/.test(x)) return "m";
  if (/approach/.test(x)) return "approaches";
  if (/retreat/.test(x)) return "retreats";
  if (/zone/.test(x)) return "zones";
  if (/week|session/.test(x)) return "sessions";
  return "count";
}

/** Returns the pieces of text whose numbers are not in the reports. An empty list means the reply passes. */
export function wrongNumbers(reply: string, weeks: Week[]): string[] {
  const allowed = allowedNumbers(weeks);
  const everything = new Set(Object.values(allowed).flatMap((s) => [...s]));
  const known = new Set(weeks.map((w) => w.week));
  const wrong: string[] = [];
  const text = reply
    .replace(/\[\[[a-z0-9-]+\]\]/g, " ") // library cards: the app shows their checked text itself
    .replace(/\b[FB][1-8]\b/g, " ") // zone names
    .replace(/^\s*\d+[.)]\s+/gm, " ") // numbered lists
    .replace(/\b(weeks?|sessions?) (\d+)(?:( ?(?:to|and|-|–) ?)(\d+)(?![\d%]|\.\d| ?(?:percent|points?|m\b|s\b)))?/gi, (all, _w, a, _sep, b) => {
      if ([a, b].some((n) => n && !known.has(Number(n)))) wrong.push(all);
      return " ";
    })
    .replace(WORDS, (_all, tens, one, small, hundred) =>
      String(hundred ? 100 : tens ? (TENS.indexOf(tens.toLowerCase()) + 2) * 10 + (one ? ONES.indexOf(one.toLowerCase()) : 0) : ONES.indexOf(small.toLowerCase())));
  for (const m of text.matchAll(NUMBER)) {
    const value = Number(m[1].replace(",", "."));
    const unit = unitOf(m[2]);
    if (!(unit ? allowed[unit] : everything).has(value)) wrong.push(m[0].trim());
  }
  for (const m of text.matchAll(VAGUE)) wrong.push(m[0]);
  return wrong;
}
