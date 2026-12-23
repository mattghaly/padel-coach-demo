// The chat loop: ask the model, check every number, ask again once if needed, and never show an unchecked reply.
import { LIBRARY } from "./library";
import { type Week, WEEKS } from "./measures";
import { wrongNumbers } from "./number-check";
import { buildSystemPrompt } from "./prompt";

export type ChatMessage = { role: "user" | "assistant"; content: string };
export type Ask = (system: string, messages: ChatMessage[]) => Promise<string>;
export type ChatResult = { reply: string; status: "checked" | "rewritten" | "withheld" };
export type ChatRequest = { weeks: Week[]; focus: string[]; messages: ChatMessage[] };

export const MAX_CHARS = 1000;
const MAX_HISTORY = 12;

/** Checks what the browser sent. The reports always come from the server, never from the browser. */
export function readRequest(body: unknown): ChatRequest | null {
  if (typeof body !== "object" || body === null) return null;
  const { sessionId, messages, focus } = body as Record<string, unknown>;
  const index = WEEKS.findIndex((w) => w.id === sessionId);
  if (index < 0 || !Array.isArray(messages) || !messages.length) return null;
  const ok = messages.every((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim() && m.content.length <= (m.role === "user" ? MAX_CHARS : 4000));
  if (!ok || messages.at(-1).role !== "user") return null;
  const recent = messages.slice(-MAX_HISTORY).map(({ role, content }): ChatMessage => ({ role, content }));
  while (recent[0].role !== "user") recent.shift();
  const titles = Array.isArray(focus) ? LIBRARY.filter((i) => focus.includes(i.id)).map((i) => i.title) : [];
  return { weeks: WEEKS.slice(0, index + 1), focus: titles, messages: recent };
}

const problems = (reply: string, weeks: Week[]) => {
  const unknown = [...reply.matchAll(/\[\[([^\]]*)\]\]/g)].filter((m) => !LIBRARY.some((i) => i.id === m[1])).map((m) => m[0]);
  return [...wrongNumbers(reply, weeks), ...unknown];
};

export async function answer({ weeks, focus, messages }: ChatRequest, ask: Ask): Promise<ChatResult> {
  const system = buildSystemPrompt(weeks, focus);
  const first = await ask(system, messages);
  const wrong = problems(first, weeks);
  if (first && !wrong.length) return { reply: first, status: "checked" };
  const second = await ask(system, [
    ...messages,
    { role: "assistant", content: first || "(empty)" },
    { role: "user", content: `[Automatic check by the app] Your last reply was not shown. These parts are not in the data: ${wrong.join("; ") || "the reply was empty"}. Write the reply again. Leave them out, or use the exact numbers from the data. Do not mention this check.` },
  ]);
  if (second && !problems(second, weeks).length) return { reply: second, status: "rewritten" };
  return { reply: "I could not write an answer whose numbers all match your report, so I am not showing it. Please ask in another way, for example about one chart.", status: "withheld" };
}
