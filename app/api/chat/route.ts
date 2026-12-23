import Anthropic from "@anthropic-ai/sdk";
import { answer, type Ask, readRequest } from "@/lib/chat";

export const maxDuration = 60;
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-6";

// A simple brake: at most 15 questions per minute for each running copy of the server.
let windowStart = 0;
let used = 0;
function tooMany() {
  if (Date.now() - windowStart > 60_000) {
    windowStart = Date.now();
    used = 0;
  }
  return ++used > 15;
}

const fail = (code: string, message: string, status: number) => Response.json({ code, message }, { status });

/** Tells the page whether the chat is switched on. The key itself never leaves the server. */
export function GET() {
  return Response.json({ available: Boolean(process.env.ANTHROPIC_API_KEY) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return fail("no_key", "The chat is switched off, because no API key is set.", 503);
  const chat = readRequest(await request.json().catch(() => null));
  if (!chat) return fail("bad_request", "The question could not be read. Keep it under 1,000 characters.", 400);
  if (tooMany()) return fail("busy", "Too many questions in one minute. Wait a moment and ask again.", 429);

  const client = new Anthropic({ apiKey, timeout: 26_000, maxRetries: 0 });
  const ask: Ask = async (system, messages) => {
    const reply = await client.messages.create({ model: MODEL, max_tokens: 2000, system, messages });
    return reply.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
  };
  try {
    return Response.json(await answer(chat, ask));
  } catch (e) {
    const status = e instanceof Anthropic.APIError ? e.status : undefined;
    console.error("Chat failed", status ?? "", e instanceof Error ? e.message : e);
    if (status === 401 || status === 403) return fail("bad_key", "The API key was not accepted. Check ANTHROPIC_API_KEY in the settings.", 502);
    if (status === 429 || status === 529) return fail("busy", "The AI service is busy or your usage limit is reached. Try again in a minute.", 503);
    if (status === 400 || status === 404) return fail("refused", "The AI service refused the request. Check your credit balance and the model name.", 502);
    return fail("failed", "The AI service did not answer. Try again.", 502);
  }
}
