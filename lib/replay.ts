// Prepares a session for the animated replay: where both players are at every second, and the time spent so far.
import { pyRound } from "./python";
import { labelPlayer, type Session, type State } from "./tactics";
import { type Zone, ZONES } from "./zones";

export const ZONE_IDS = Object.keys(ZONES) as Zone[];
export type Frame = { zone: Zone; partner: Zone | null; state: State | null; front: number; shares: number[] };

/** frames[t] describes the session after t seconds (t = 0 is the start). A second without a reading keeps the last place. */
export function buildReplay(session: Session): Frame[] {
  const me = labelPlayer(session.zone).labels;
  const other = session.zone2 ? labelPlayer(session.zone2).labels : null;
  const counts = ZONE_IDS.map(() => 0);
  const total = me.filter((l) => l.zone).length;
  let known = 0;
  let front = 0;
  let zone = me.find((l) => l.zone)?.zone ?? "B1";
  let partner = other?.find((l) => l.zone)?.zone ?? null;
  const frames: Frame[] = [{ zone, partner, state: null, front: 0, shares: [...counts] }];
  me.forEach((l, i) => {
    if (l.zone) {
      zone = l.zone;
      known++;
      if (l.half === "F") front++;
      counts[ZONE_IDS.indexOf(zone)]++;
    }
    partner = other?.[i]?.zone ?? partner;
    const pct = (c: number, of: number) => (of ? pyRound((100 * c) / of, 1) : 0);
    // "front" is the share so far; the zones grow towards their share of the whole session.
    frames.push({ zone, partner, state: l.state, front: pct(front, known), shares: counts.map((c) => pct(c, total)) });
  });
  return frames;
}
