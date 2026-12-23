// Prepared chat answers. They need no AI and no internet. The sentences were written before the demo;
// the numbers are filled in from the reports, and the tests run the number check on every answer.
import { findings } from "./coach";
import { TEAM_KEYS, type Week } from "./measures";
import { changes } from "./number-check";

type Prepared = { question: string; answer: (weeks: Week[]) => string };
const last = (weeks: Week[]) => weeks[weeks.length - 1];

export const PREPARED: Prepared[] = [
  {
    question: "What stands out in this session?",
    answer: (weeks) => {
      const w = last(weeks);
      const r = w.report;
      const kind = r.positional_attack_pct >= 60 ? "an attacking session" : r.positional_attack_pct <= 40 ? "a defending session" : "a mixed session";
      const other = findings(w).find((f) => !["front-high", "front-low"].includes(f.id));
      return `By position, week ${w.week} was ${kind}. You were in the front half (the half nearest the net) for ${r.positional_attack_pct}% of the time, and your average distance from the net was ${r.avg_distance_from_net_m} m.${other ? `\n\n${other.text}` : ""}\n\nThis tells you where you stood. It does not tell you how well you played.`;
    },
  },
  {
    question: "What should I work on next?",
    answer: (weeks) => {
      const [a, b] = findings(last(weeks));
      return `This advice is based on your numbers. ${a.text}\n[[${a.item}]]${b ? `\nThen there is this. ${b.text}\n[[${b.item}]]` : ""}`;
    },
  },
  {
    question: "Have I changed since the earlier weeks?",
    answer: (weeks) => {
      const w = last(weeks);
      if (weeks.length === 1) return "This is the first session, so there is nothing to compare it with yet. Choose a later week and ask me again.";
      const before = weeks[weeks.length - 2];
      const say = (from: Week) => {
        const c = changes(from, w);
        return `you spent ${c.front_half_change_points} percentage points ${c.front_half_direction} of your time in the front half, and stood ${c.distance_change_m} m ${c.distance_direction} on average`;
      };
      const back = [before.report.longest_defend_s, w.report.longest_defend_s];
      return `Yes, your position changed. Compared with week ${before.week}, ${say(before)}.${weeks.length > 2 ? ` Compared with week 1, ${say(weeks[0])}.` : ""}\n\nYour longest stay at the back went ${back[1] > back[0] ? "up" : "down"} from ${back[0]} s to ${back[1]} s.${back[1] > back[0] ? " So not everything moved in the same direction." : ""}\n\nMore time at the front is a change of place, not proof of better play.`;
    },
  },
  {
    question: "How did my partner and I stand as a pair?",
    answer: (weeks) => {
      const t = last(weeks).report.team!;
      return `You were both in the front half for ${t[TEAM_KEYS.net]}% of the time and both at the back for ${t[TEAM_KEYS.back]}%. For ${t[TEAM_KEYS.split]}% one of you was in front while the other was at the back. The longest time split like that was ${t.longest_split_s} s.\n\nThis idea can help you close the gap:\n[[move-as-pair]]`;
    },
  },
  {
    question: "How often did I go to the net?",
    answer: (weeks) => {
      const r = last(weeks).report;
      return `You made ${r.net_approaches} net approaches (moves from the back half to the front half) and ${r.retreats} retreats (moves back). Your longest stay in the front half was ${r.longest_attack_s} s.\n\nI count a move only when you stay in the new half for at least 2 seconds.`;
    },
  },
  {
    question: "Was my volley good today?",
    answer: (weeks) => {
      const r = last(weeks).report;
      return `I cannot tell you that. This data shows only where you stood, not how you hit the ball, which shot you chose or who won the point.\n\nWhat I can say is how long you were in the places where players often volley (hit the ball before it bounces): ${r.row_pct.NET}% right at the net and ${r.row_pct.FWD}% a few steps behind it. A coach who watches you play can judge the volley itself.`;
    },
  },
];

export const preparedAnswer = (question: string, weeks: Week[]) => PREPARED.find((p) => p.question === question)?.answer(weeks);
