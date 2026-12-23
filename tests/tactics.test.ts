import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pyRound } from "../lib/python";
import { WEEKS } from "../lib/measures";
import { demoSessions } from "../lib/sessions";
import { analyse, parseSession, type Report, type Session } from "../lib/tactics";

const json = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const week = (n: number) => parseSession(readFileSync(`data/week${n}.csv`, "utf8"));

describe("the original demo session (week 3)", () => {
  const r = analyse(week(3));
  it("gives exactly the report of tactics.py", () => {
    expect(r).toEqual(json("tests/fixtures/demo_session_report.json"));
  });
  it("gives the numbers named in the plan", () => {
    expect(r.positional_attack_pct).toBe(48.3);
    expect([r.net_approaches, r.retreats]).toEqual([13, 12]);
    expect([r.left_side_pct, r.middle_lanes_pct, r.avg_distance_from_net_m]).toEqual([40.1, 63.1, 5.21]);
    expect(r.time_pct).toEqual({ ATTACK: 41.7, DEFEND: 45.5, TRANSITION: 12.8 });
    expect(r.top_zones).toEqual([["B3", 21.3], ["B2", 17.4], ["F3", 9.8]]);
  });
});

describe("the five weekly sessions", () => {
  it.each([1, 2, 3, 4, 5])("week %i matches Python, and the app uses the same data as the CSV file", (n) => {
    expect(analyse(week(n))).toEqual(json("tests/fixtures/weekly_reports.json")[`week${n}`]);
    const { zone, zone2, invented } = demoSessions[n - 1];
    expect({ zone, zone2 }).toEqual(week(n));
    expect(invented).toBe(true);
  });
  it("shows more time in the front half every week", () => {
    const front = WEEKS.map((d) => d.report.positional_attack_pct);
    expect(front).toEqual([...front].sort((a, b) => a - b));
  });
});

it("random sessions (gaps, very short, one or two players) match Python", () => {
  const file = process.env.FUZZ_FILE ?? "tests/fixtures/random_sessions.json";
  const cases: { session: Session; report: Report }[] = json(file);
  for (const c of cases) expect(analyse(c.session)).toEqual(c.report);
  expect(cases.length).toBe(Number(process.env.FUZZ_N ?? 40));
});

it("rounds like Python", () => {
  expect([pyRound(12.5), pyRound(13.5), pyRound(6.25, 1), pyRound(18.75, 1), pyRound(0.05, 1), pyRound(2.675, 2), pyRound(100)]).toEqual([12, 14, 6.2, 18.8, 0.1, 2.67, 100]);
});

it("gives a clear error for unusable files", () => {
  expect(() => parseSession("a,b\n1,2")).toThrow(/columns/);
  expect(() => parseSession("t,zone\nx,B1")).toThrow(/time/);
  expect(() => analyse(parseSession("t,zone\n0,\n1,Z9"))).toThrow(/No usable/);
});
