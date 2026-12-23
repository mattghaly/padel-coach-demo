// Written in advance by an AI model (Claude) and stored here, so they need no internet and no key.
// The tests check every number in them against the reports.
import data from "../data/explanations.json";

export type Panel = "headline" | "map" | "depth" | "side" | "time";
export type ProgressPanel = keyof typeof data.progress;
export const explain = (weekId: string, panel: Panel): string => (data as unknown as Record<string, Record<Panel, string>>)[weekId][panel];
export const explainProgress = (panel: ProgressPanel): string => data.progress[panel];
