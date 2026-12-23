// The live coach inside Claude: the page asks Claude through the viewer's own Claude account, so there is no key.
// The number check is the same code as on the website; here it runs in the browser.
import { answer, type Ask, readRequest } from "../lib/chat";
import type { AskCoach } from "../lib/coach-client";

type Sample = (input: { role: string; content: string }[], opts: { modelTier: string; cache: boolean }) => Promise<{ text: string }>;
declare global {
  interface Window { claude?: { use(name: string): Promise<unknown> } }
}
const MESSAGES: Record<string, string> = {
  not_granted: "Claude was not allowed to answer. Send the question again and press Allow.",
  rate_limited: "Your Claude limit is reached for now. Wait a little and send it again.",
};

export function connectCoach(ready: (ask: AskCoach | null) => void) {
  // Prepared answers are offered after a few seconds; the live coach still takes over if it arrives later.
  const wait = setTimeout(() => ready(null), 6000);
  const use = window.claude?.use("sample") ?? Promise.resolve(null);
  use.then((s) => { clearTimeout(wait); ready(s ? asker(s as Sample) : null); }).catch(() => { clearTimeout(wait); ready(null); });
}

const asker = (sample: Sample): AskCoach => async (q) => {
  const request = readRequest(q);
  if (!request) throw new Error("The question could not be read. Keep it under 1,000 characters.");
  const ask: Ask = async (system, [first, ...rest]) =>
    (await sample([{ role: "user", content: `${system}\n\nThe conversation with the player starts here.\n\n${first.content}` }, ...rest], { modelTier: "default", cache: false })).text.trim();
  try {
    return await answer(request, ask);
  } catch (e) {
    throw new Error(MESSAGES[(e as { code?: string })?.code ?? ""] ?? "Claude did not answer. Send it again.");
  }
};
