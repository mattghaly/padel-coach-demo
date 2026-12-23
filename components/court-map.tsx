"use client";
import { useState } from "react";
import type { Week } from "@/lib/measures";
import { type Zone, ZONES, zoneInfo } from "@/lib/zones";

const RAMP = ["#cce3fd", "#b6d5f8", "#9dc8f7", "#84b9f3", "#6aabf1", "#519ced", "#338ced", "#257de0", "#2370cd", "#1b64be", "#1757ac", "#0f4a96", "#0e3d7e"];
const TOP = 30; // the same scale for every week, so colours can be compared between weeks
const step = (pct: number) => Math.min(RAMP.length - 1, Math.floor((pct / TOP) * RAMP.length));

const LANES = ["far left", "left centre", "right centre", "far right"];
export function zoneName(z: Zone) {
  const i = zoneInfo(z);
  const row = i.row === "NET" ? "at the net" : i.row === "FWD" ? "forward zone" : "back half";
  return `${row}, ${LANES[Math.floor(i.x / 2.5)]}`;
}

export function CourtMap({ week }: { week: Week }) {
  const [picked, setPicked] = useState<Zone | null>(null);
  const shown = picked ?? week.report.top_zones[0][0];
  return (
    <div className="court">
      <svg viewBox="-0.35 -0.35 10.7 11.25" role="group" aria-label="Map of the half court with 12 zones. The net is at the bottom.">
        <rect x="-0.2" y="-0.2" width="10.4" height="10.4" fill="#123a73" rx="0.12" />
        {(Object.keys(ZONES) as Zone[]).map((z) => {
          const [x0, x1, y0, y1] = ZONES[z];
          const pct = week.zones[z];
          const s = step(pct);
          const ink = s >= 7 ? "#fff" : "#10233a";
          return (
            <g key={z} role="button" tabIndex={0} aria-pressed={shown === z} aria-label={`${z}, ${zoneName(z)}: ${pct.toFixed(1)}% of the time`} className="zone"
              onMouseEnter={() => setPicked(z)} onFocus={() => setPicked(z)} onClick={() => setPicked(z)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPicked(z); } }}>
              <rect x={x0 + 0.04} y={10 - y1 + 0.04} width={x1 - x0 - 0.08} height={y1 - y0 - 0.08} fill={RAMP[s]} />
              {shown === z && <rect className="ring" x={x0 + 0.13} y={10 - y1 + 0.13} width={x1 - x0 - 0.26} height={y1 - y0 - 0.26} />}
              <text x={(x0 + x1) / 2} y={10 - (y0 + y1) / 2 + 0.02} fill={ink} className="zone-value">{pct.toFixed(1)}%</text>
              <text x={(x0 + x1) / 2} y={10 - (y0 + y1) / 2 + 0.55} fill={ink} className="zone-id">{z}</text>
            </g>
          );
        })}
        <line x1="-0.35" x2="10.35" y1="10.18" y2="10.18" className="net" />
        <text x="5" y="10.75" className="net-label">Net</text>
      </svg>
      <p className="map-readout" aria-live="polite"><strong>{shown}</strong>, {zoneName(shown)}: <strong>{week.zones[shown].toFixed(1)}%</strong> of the time</p>
      <div className="scale" aria-hidden="true"><span>0%</span><i style={{ background: `linear-gradient(90deg, ${RAMP.join(",")})` }} /><span>{TOP}% or more</span></div>
      <p className="hint">Left and right are as you see them from the net, looking to the back glass.</p>
    </div>
  );
}
