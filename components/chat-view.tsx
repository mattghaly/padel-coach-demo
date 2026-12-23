"use client";
import { useEffect, useRef, useState } from "react";
import type { ChatResult } from "@/lib/chat";
import { weekById, WEEKS } from "@/lib/measures";
import { type SavedMessage, update, useMemory } from "@/lib/store";
import { AboutNumbers } from "./about-numbers";
import { AdviceItem } from "./advice";
import { WeekPicker } from "./week-picker";

const QUESTIONS = ["What went well in this session?", "What should I work on next?", "Have I changed since the earlier weeks?", "Was my volley good today?"];
const STATUS: Record<ChatResult["status"], string> = {
  checked: "Numbers checked: they all appear in your reports.",
  rewritten: "The first answer had a wrong number and was rejected. This second answer passed the check.",
  withheld: "Answer rejected by the number check.",
};

function Reply({ message, weekId }: { message: SavedMessage; weekId: string }) {
  return (
    <div className="msg coach-msg">
      {message.content.split(/(\[\[[a-z0-9-]+\]\])/).map((part, i) => {
        const id = part.match(/^\[\[(.+)\]\]$/)?.[1];
        if (id) return <AdviceItem key={i} id={id} weekId={weekId} />;
        return part.split(/\n+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).map((t, k) => <p key={`${i}-${k}`}>{t.trim()}</p>);
      })}
      {message.status && <p className={`status ${message.status}`}>{message.status === "withheld" ? "⚠" : "✓"} {STATUS[message.status]}</p>}
    </div>
  );
}

export function ChatView() {
  const { weekId, chats, focus } = useMemory();
  const week = weekById(weekId) ?? WEEKS[0];
  const messages = chats[weekId] ?? [];
  const [state, setState] = useState<"loading" | "on" | "off" | "offline">("loading");
  const [text, setText] = useState("");
  const [waiting, setWaiting] = useState<string | null>(null);
  const [error, setError] = useState<{ weekId: string; message: string } | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/chat").then((r) => r.json()).then((d) => setState(d.available ? "on" : "off")).catch(() => setState("offline"));
  }, []);
  useEffect(() => {
    if (waiting || error) end.current?.scrollIntoView({ block: "nearest" });
  }, [waiting, error, messages.length]);

  async function send(question: string) {
    const content = question.trim();
    if (!content || waiting || state !== "on") return;
    const id = weekId;
    const history: SavedMessage[] = [...messages, { role: "user", content }];
    const save = (list: SavedMessage[]) => update((m) => ({ chats: { ...m.chats, [id]: list } }));
    save(history);
    setText("");
    setError(null);
    setWaiting(id);
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId: id, focus: focus.map((f) => f.item), messages: history.map(({ role, content }) => ({ role, content })) }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      save([...history, { role: "assistant", content: data.reply, status: data.status }]);
    } catch (e) {
      save(messages);
      setText(content);
      setError({ weekId: id, message: e instanceof TypeError ? "No connection to the server. Check your internet and send it again." : e instanceof Error && e.message ? e.message : "The coach did not answer. Send it again." });
    } finally {
      setWaiting(null);
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Ask the coach about week {week.week}</h1>
          <p>{week.week === 1 ? "The coach knows this session." : `The coach knows this session and the ones before it (weeks 1 to ${week.week}).`} It can talk about your position on court, not your technique or the score.</p>
        </div>
        <WeekPicker label="Choose the session to talk about" />
      </div>

      {(state === "off" || state === "offline") && (
        <div className="off" role="status">
          <h2>{state === "off" ? "The chat is not switched on yet" : "The chat needs an internet connection"}</h2>
          <p>{state === "off" ? "The owner of this demo still has to add an API key (a private code that lets the app use the AI model) in the setting ANTHROPIC_API_KEY." : "The app could not reach its server. Connect to the internet and reload this page."} The charts, explanations, suggestions and progress all work without the chat.</p>
        </div>
      )}

      <section className="chat" aria-label="Chat">
        <div className="messages" aria-live="polite">
          {!messages.length && (
            <div className="starters">
              <p>{state === "on" ? "Start with one of these, or write your own question." : "When the chat is on, you can ask questions like these."}</p>
              {QUESTIONS.map((q) => <button key={q} type="button" disabled={state !== "on" || !!waiting} onClick={() => send(q)}>{q}</button>)}
            </div>
          )}
          {messages.map((m, i) => (m.role === "user" ? <div key={i} className="msg my-msg"><p>{m.content}</p></div> : <Reply key={i} message={m} weekId={weekId} />))}
          {waiting === weekId && <p className="thinking">The coach is reading your report and checking the numbers…</p>}
          {error?.weekId === weekId && <p className="error" role="alert">{error.message}</p>}
          <div ref={end} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <label htmlFor="question">Your question</label>
          <textarea id="question" rows={2} maxLength={1000} value={text} disabled={state !== "on"} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text); } }} />
          <button type="submit" className="button" disabled={state !== "on" || !!waiting || !text.trim()}>Send</button>
        </form>
        {!!messages.length && !waiting && <button type="button" className="link" onClick={() => update((m) => ({ chats: { ...m.chats, [weekId]: [] } }))}>Clear this chat</button>}
      </section>
      <p className="hint">The number check makes sure that each number exists in your reports. It cannot check everything a sentence says, so use the charts to confirm. Questions are sent to the AI service; do not write private information.</p>
      <AboutNumbers />
    </>
  );
}
