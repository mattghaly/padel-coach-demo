// The 12 half-court zones (same numbers as field.py). x is measured from the left wall, y from the net, in metres.
export type Zone = "B1" | "B2" | "B3" | "B4" | "F1" | "F2" | "F3" | "F4" | "F5" | "F6" | "F7" | "F8";
export type Half = "F" | "B";
export type Row = "NET" | "FWD" | "BACK";

const XS = [0, 2.5, 5, 7.5, 10];
export const ZONES = {} as Record<Zone, readonly [x0: number, x1: number, y0: number, y1: number]>;
for (let c = 0; c < 4; c++) {
  ZONES[`B${c + 1}` as Zone] = [XS[c], XS[c + 1], 5, 10];
  ZONES[`F${c + 1}` as Zone] = [XS[c], XS[c + 1], 2.5, 5];
  ZONES[`F${c + 5}` as Zone] = [XS[c], XS[c + 1], 0, 2.5];
}

export const isZone = (s: string): s is Zone => Object.hasOwn(ZONES, s);

export function zoneInfo(z: Zone) {
  const [x0, x1, y0, y1] = ZONES[z];
  const x = (x0 + x1) / 2;
  return {
    half: (y1 <= 5 ? "F" : "B") as Half,
    row: (y1 <= 2.5 ? "NET" : y1 <= 5 ? "FWD" : "BACK") as Row,
    x,
    y: (y0 + y1) / 2,
    side: x < 5 ? ("LEFT" as const) : ("RIGHT" as const),
    middle: x >= 2.5 && x <= 7.5,
  };
}
