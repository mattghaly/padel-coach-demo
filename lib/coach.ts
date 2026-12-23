// The rules find what stands out in the numbers. They run without any AI model.
import { LIBRARY } from "./library";
import { TEAM_KEYS, type Week } from "./measures";

// These limits are design choices of this demo, not values from research.
export const LIMITS = { longBack: 40, manySplit: 45, fewApproaches: 10, shortNet: 30, longNet: 35, sideLow: 42, sideHigh: 58 };

export type Finding = { id: string; text: string; item: string };

export function findings(w: Week): Finding[] {
  const r = w.report;
  const split = r.team?.[TEAM_KEYS.split] ?? 0;
  const front = r.positional_attack_pct;
  const rules: [boolean, Finding][] = [
    [front >= 60, { id: "front-high", item: "hold-the-net", text: `You spent ${front}% of the time in the front half, so by position this was an attacking session. Now practise keeping that place.` }],
    [front <= 40, { id: "front-low", item: "serve-marker", text: `You spent only ${front}% of the time in the front half (the half nearest the net). A simple way to get there more often is to start with your serve.` }],
    [r.longest_defend_s >= LIMITS.longBack, { id: "long-back", item: "lob-and-forward", text: `Your longest stay at the back was ${r.longest_defend_s} s in a row. Look for a way to come forward earlier.` }],
    [split >= LIMITS.manySplit, { id: "split", item: "move-as-pair", text: `For ${split}% of the time, one of you was in the front half while the other was at the back. That can leave a gap between you.` }],
    [r.net_approaches <= LIMITS.fewApproaches, { id: "few-approaches", item: "forward-after-deep", text: `You went to the net ${r.net_approaches} times in this session (a net approach is a move from the back half to the front half). Practise choosing more moments to go.` }],
    [r.retreats > r.net_approaches, { id: "more-retreats", item: "back-and-return", text: `You moved back ${r.retreats} times and forward ${r.net_approaches} times. Practise coming forward again after you have been pushed back.` }],
    [r.longest_attack_s < LIMITS.shortNet, { id: "short-net", item: "three-volleys", text: `Your longest stay in the front half was ${r.longest_attack_s} s. Practise holding the position once you have it.` }],
    [r.longest_attack_s >= LIMITS.longNet && front < 60, { id: "long-net", item: "cover-the-middle", text: `You once stayed in the front half for ${r.longest_attack_s} s in a row. Keep that, and check that your spot covers the middle.` }],
    [r.row_pct.NET >= r.row_pct.FWD, { id: "tight-net", item: "net-spot", text: `When you were in front, you were right at the net (${r.row_pct.NET}%) as often as a few steps back (${r.row_pct.FWD}%).` }],
    [r.left_side_pct <= LIMITS.sideLow || r.left_side_pct >= LIMITS.sideHigh, { id: "side", item: "agree-sides", text: `You spent ${r.left_side_pct}% of the time on the left of the court map and ${w.right_side_pct}% on the right. That is fine if it is the side you agreed with your partner.` }],
  ];
  return rules.filter(([applies]) => applies).map(([, f]) => f);
}

export type Suggestion = { basis: "numbers" | "general"; why: string; item: string };

const GENERAL: { item: string; why: string }[] = [
  { item: "warm-up", why: "Useful before every session." },
  { item: "call-early", why: "Useful for every pair, at every level." },
  { item: "side-steps", why: "Good footwork helps in every part of the court." },
  { item: "close-to-finish", why: "Good to know when you decide whether to finish a point." },
  { item: "two-up-two-back", why: "One game that trains both the front and the back position." },
];

/** 3 to 5 suggestions: at most 4 from the player's numbers, then general advice. */
export function suggestions(w: Week): Suggestion[] {
  const own = findings(w).slice(0, 4).map((f): Suggestion => ({ basis: "numbers", why: f.text, item: f.item }));
  const extra = own.length >= 4 ? 1 : 2;
  const general = Array.from({ length: extra }, (_, i): Suggestion => ({ basis: "general", ...GENERAL[(w.week - 1 + i) % GENERAL.length] }));
  return [...own, ...general];
}

for (const id of GENERAL.map((g) => g.item)) if (!LIBRARY.some((i) => i.id === id)) throw new Error(`Unknown library item ${id}`);
