import { describe, expect, it } from "vitest";
import explanations from "../data/explanations.json";
import { answer, type Ask, readRequest } from "../lib/chat";
import { findings, suggestions } from "../lib/coach";
import { LIBRARY, SOURCES } from "../lib/library";
import { WEEKS } from "../lib/measures";
import { PREPARED } from "../lib/prepared";
import { buildReplay, ZONE_IDS } from "../lib/replay";
import { demoSessions } from "../lib/sessions";
import { wrongNumbers } from "../lib/number-check";

const upTo = (n: number) => WEEKS.slice(0, n);

describe("library", () => {
  it("has 15 to 20 items, unique ids and only known sources, and every source is used", () => {
    expect(LIBRARY.length).toBeGreaterThanOrEqual(15);
    expect(LIBRARY.length).toBeLessThanOrEqual(20);
    expect(new Set(LIBRARY.map((i) => i.id)).size).toBe(LIBRARY.length);
    const used = new Set(LIBRARY.flatMap((i) => i.sources));
    expect([...used].sort()).toEqual(SOURCES.map((s) => s.id).sort());
  });
});

describe("prepared texts", () => {
  const { progress, ...byWeek } = explanations;
  const cases = Object.entries(byWeek).flatMap(([id, panels]) => Object.entries(panels).map(([p, text]) => [id, p, text] as const));
  it("covers 5 weeks and 5 panels", () => expect(cases.length).toBe(25));
  it.each(cases)("%s %s uses only that week's numbers, in one or two sentences", (id, _p, text) => {
    expect(wrongNumbers(text, WEEKS.filter((w) => w.id === id))).toEqual([]);
    expect(text.split(/[.!?](?:\s|$)/).filter(Boolean).length).toBeLessThanOrEqual(2);
  });
  it.each(Object.entries(progress))("progress %s uses only numbers from the history", (_p, text) => {
    expect(wrongNumbers(text, WEEKS)).toEqual([]);
  });
});

describe("prepared chat answers", () => {
  it.each(WEEKS.flatMap((w, i) => PREPARED.map((p) => [w.id, p.question, p.answer(upTo(i + 1)), i + 1] as const)))("%s: %s", (_id, _q, text, n) => {
    expect(wrongNumbers(text, upTo(n))).toEqual([]);
    expect(text).not.toMatch(/undefined|NaN|null/);
    for (const [, id] of text.matchAll(/\[\[(.+?)\]\]/g)) expect(LIBRARY.some((i) => i.id === id)).toBe(true);
  });
});

describe("replay", () => {
  it.each(WEEKS)("$id ends with exactly the numbers of the report", (w) => {
    const frames = buildReplay(demoSessions.find((s) => s.id === w.id)!);
    const end = frames[frames.length - 1];
    expect(frames).toHaveLength(w.report.duration_s + 1);
    expect(end.front).toBe(w.report.positional_attack_pct);
    expect(end.shares).toEqual(ZONE_IDS.map((z) => w.zones[z]));
  });
});

describe("suggestions", () => {
  it.each(WEEKS)("$id gives 3 to 5, both kinds, no repeats, only true numbers", (w) => {
    const s = suggestions(w);
    expect(s.length).toBeGreaterThanOrEqual(3);
    expect(s.length).toBeLessThanOrEqual(5);
    expect(new Set(s.map((x) => x.basis)).size).toBe(2);
    expect(new Set(s.map((x) => x.item)).size).toBe(s.length);
    for (const x of s) {
      expect(LIBRARY.some((i) => i.id === x.item)).toBe(true);
      expect(wrongNumbers(x.why, [w])).toEqual([]);
    }
  });
  it("finds what the rules should find", () => {
    expect(WEEKS.map((w) => findings(w).map((f) => f.id))).toEqual([
      ["front-low", "long-back", "split", "few-approaches", "tight-net"],
      ["few-approaches", "more-retreats", "short-net"],
      ["long-back", "split", "short-net", "side"],
      ["more-retreats", "long-net"],
      ["front-high", "long-back", "side"],
    ]);
  });
});

describe("number check", () => {
  it.each([
    "You were in front 48.3% of the time, with 13 net approaches and 12 retreats.",
    "Up from 32.5% in week 1 to 48.3% in week 3, a change of 15.8 percentage points.",
    "Thirteen net approaches. Your 41-second stay at the back was the longest.",
    "Over three sessions you moved from 5.8 m to 5.21 metres. Try this:\n[[two-up-two-back]]\nZone B3 leads.",
    "The zone is right about 85% of the time. There are 12 zones.",
    "Both of you were split for 49.1 percent of the time. One idea: go forward together.",
  ])("accepts: %s", (t) => expect(wrongNumbers(t, upTo(3))).toEqual([]));

  it.each([
    ["You were in front 48% of the time.", 1],
    ["You made 14 net approaches.", 1],
    ["You made 41 net approaches.", 1], // 41 exists, but as seconds
    ["You won 6 points at the net.", 1],
    ["You approached fifteen times and spent sixty percent in front.", 2],
    ["You spent twice as long at the back.", 1],
    ["In week 5 you reached 63.4%.", 2], // a later week is not known yet in week 3
    ["Train this for 20 minutes, 3 times.", 2],
    ["You moved 5.21% closer.", 1],
  ])("rejects: %s", (t, n) => expect(wrongNumbers(t, upTo(3))).toHaveLength(n));
});

describe("chat loop", () => {
  const req = readRequest({ sessionId: "week3", messages: [{ role: "user", content: "How did I do?" }], focus: ["net-spot", "nonsense"] })!;
  const fake = (...replies: string[]) => {
    const calls: Parameters<Ask>[] = [];
    const ask: Ask = async (...args) => (calls.push(args), replies[calls.length - 1]);
    return { ask, calls };
  };
  it("shows a correct reply directly, and sends no later weeks", async () => {
    const f = fake("You were in front 48.3% of the time.");
    expect(await answer(req, f.ask)).toEqual({ reply: "You were in front 48.3% of the time.", status: "checked" });
    expect(f.calls[0][0]).toContain('"week":3');
    expect(f.calls[0][0]).not.toContain('"week":4');
    expect(req.focus).toEqual(["Stand a few steps back from the net, not on top of it"]);
  });
  it("asks again after a wrong number", async () => {
    const f = fake("You were in front 70% of the time.", "You were in front 48.3% of the time.");
    expect((await answer(req, f.ask)).status).toBe("rewritten");
    expect(f.calls[1][1].at(-1)!.content).toContain("70%");
  });
  it("never shows a reply that fails twice, or an invented library item", async () => {
    const r = await answer(req, fake("70%", "Try [[magic-smash]]").ask);
    expect(r.status).toBe("withheld");
    expect(r.reply).not.toMatch(/70|magic/);
  });
  it("refuses broken requests", () => {
    const m = [{ role: "user", content: "Hi" }];
    for (const bad of [null, "x", {}, { sessionId: "week9", messages: m }, { sessionId: "week1", messages: [] }, { sessionId: "week1", messages: [{ role: "system", content: "x" }] },
      { sessionId: "week1", messages: [{ role: "user", content: "x".repeat(1001) }] }, { sessionId: "week1", messages: [...m, { role: "assistant", content: "x" }] }])
      expect(readRequest(bad)).toBeNull();
  });
});
