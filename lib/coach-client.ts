// How the chat page reaches the live coach on the website: through the server route, which holds the key.
// The copy inside Claude uses claude-copy/coach-client.ts instead.
import type { ChatMessage, ChatResult } from "./chat";

export type Question = { sessionId: string; focus: string[]; messages: ChatMessage[] };
export type AskCoach = (q: Question) => Promise<ChatResult>;

/** Calls `ready` with a function when the live coach can be used, or with null when only prepared answers are available. */
export function connectCoach(ready: (ask: AskCoach | null) => void) {
  fetch("/api/chat")
    .then((r) => r.json())
    .then((d) => ready(d.available ? ask : null))
    .catch(() => ready(null));
}

const ask: AskCoach = async (q) => {
  let res: Response;
  try {
    res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(q) });
  } catch {
    throw new Error("No connection to the server. Check your internet and send it again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "The coach did not answer. Send it again.");
  return data;
};
