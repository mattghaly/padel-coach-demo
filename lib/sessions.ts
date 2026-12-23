// The five INVENTED weekly sessions of the "Demo Player".
import data from "../data/sessions.json";
import type { Session } from "./tactics";

export const PLAYER_NAME = "Demo Player";
export const INVENTED_NOTICE = "Invented demo data. No real player was measured in these sessions.";

export type StoredSession = Session & { id: string; week: number; invented: true };
export const demoSessions = data as StoredSession[];
