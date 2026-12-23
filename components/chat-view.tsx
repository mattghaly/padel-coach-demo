"use client";
import { useEffect, useRef, useState } from "react";
import { type AskCoach, connectCoach } from "@/lib/coach-client";
import { weekById, WEEKS } from "@/lib/measures";
import { PREPARED, preparedAnswer } from "@/lib/prepared";
import { type SavedMessage, update, useMemory } from "@/lib/store";
import { AboutNumbers } from "./about-numbers";
import { AdviceItem } from "./advice";
import { gsap, motionOK, Title, useGSAP } from "./motion";
import { WeekPicker } from "./week-picker";

const STATUS: Record<NonNullable<SavedMessage["status"]>, string> = {
  checked: "✓ Numbers checked: they all appear in your reports.",
  rewritten: "✓ The first answer had a wrong number and was rejected. This second answer passed the check.",
  withheld: "⚠ Answer rejected by the number check.",
  prepared: "Prepared answer, written before the demo. No live AI was used.",
};

function Message({ message, weekId }: { message: SavedMessage; weekId: string }) {
  if (message.role === "user") return <div className="msg my-msg"><p>{message.content}</p></div>;
  return (
    <div className="msg coach-msg">
      {message.content.split(/(\[\[[a-z0-9-]+\]\])/).map((part, i) => {
        const id = part.match(/^\[\[(.+)\]\]$/)?.[1];
        if (id) return <AdviceItem key={i} id={id} weekId={weekId} />;
        return part.split(/\n+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).map((t, k) => <p key={`${i}-${k}`}>{t.trim()}</p>);
      })}
      {message.status && <p className="status">{STATUS[message.status]}</p>}
    </div>
  );
}

const Ball = () => <span className="thinking" role="status"><b className="ball" /><b className="ball-shadow" />The coach is reading your report and checking the numbers</span>;

export function ChatView() {
  const { weekId, chats, focus } = useMemory();
  const week = weekById(weekId) ?? WEEKS[0];
  const weeks = WEEKS.slice(0, WEEKS.indexOf(week) + 1);
  const messages = chats[weekId] ?? [];
  const [live, setLive] = useState<AskCoach | null | "looking">("looking");
  const [text, setText] = useState("");
  const [waiting, setWaiting] = useState<string | null>(null);
  const [error, setError] = useState<{ weekId: string; message: string } | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const count = useRef(messages.length);
  const ask = typeof live === "function" ? live : null;

  useEffect(() => connectCoach((fn) => setLive(() => fn)), []);
  useGSAP(() => {
    const isNew = messages.length > count.current;
    count.current = messages.length;
    const last = list.current?.querySelector(".msg:last-of-type");
    if (isNew && last) {
      [...list.current!.querySelectorAll(".my-msg")].at(-1)?.scrollIntoView({ block: "start", behavior: motionOK() ? "smooth" : "auto" });
      if (motionOK()) gsap.from(last.children, { y: 18, autoAlpha: 0, duration: 0.5, ease: "power3.out", stagger: 0.12, clearProps: "all" });
    }
  }, { dependencies: [messages.length, weekId] });
  useGSAP(() => {
    if (!waiting || !motionOK()) return;
    gsap.to(".thinking .ball", { y: -22, duration: 0.38, ease: "power2.out", repeat: -1, yoyo: true });
    gsap.to(".thinking .ball-shadow", { scaleX: 0.4, autoAlpha: 0.25, duration: 0.38, ease: "power2.out", repeat: -1, yoyo: true });
  }, { dependencies: [waiting], revertOnUpdate: true });

  async function send(question: string) {
    const content = question.trim();
    if (!content || waiting || live === "looking") return;
    const id = weekId;
    const history: SavedMessage[] = [...messages, { role: "user", content }];
    const save = (l: SavedMessage[]) => update((m) => ({ chats: { ...m.chats, [id]: l } }));
    setError(null);
    if (!ask) {
      const reply = preparedAnswer(content, weeks);
      if (reply) save([...history, { role: "assistant", content: reply, status: "prepared" }]);
      return;
    }
    save(history);
    setText("");
    setWaiting(id);
    try {
      const { reply, status } = await ask({ sessionId: id, focus: focus.map((f) => f.item), messages: history.map(({ role, content }) => ({ role, content })) });
      save([...history, { role: "assistant", content: reply, status }]);
    } catch (e) {
      save(messages);
      setText(content);
      setError({ weekId: id, message: e instanceof Error && e.message ? e.message : "The coach did not answer. Send it again." });
    } finally {
      setWaiting(null);
    }
  }

  return (
    <>
      <section className="band court-band chat-top">
        <WeekPicker label="Choose the session to talk about" />
        <Title text={`Ask the coach about week ${week.week}`} />
        <p>{week.week === 1 ? "The coach knows this session." : `The coach knows weeks 1 to ${week.week}.`} It can talk about your position on court, not your technique or the score.</p>
      </section>
      <section className="band chat" aria-label="Chat">
        <p className="mode">{live === "looking" ? "Looking for the live coach" : ask ? <><strong>The live coach is on.</strong> Write your own question or press one of these.</> : <><strong>Prepared answers.</strong> Choose a question. The answers were written before the demo and use the real numbers of the chosen week. The live AI coach is off here.</>}</p>
        <div className="starters">
          {PREPARED.map((p) => <button key={p.question} type="button" disabled={live === "looking" || !!waiting} onClick={() => send(p.question)}>{p.question}</button>)}
        </div>
        <div className="messages" ref={list} aria-live="polite">
          {messages.map((m, i) => <Message key={i} message={m} weekId={weekId} />)}
          {waiting === weekId && <Ball />}
          {error?.weekId === weekId && <p className="error" role="alert">{error.message}</p>}
        </div>
        {ask && (
          <form onSubmit={(e) => { e.preventDefault(); send(text); }}>
            <label htmlFor="question">Your question</label>
            <textarea id="question" rows={2} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text); } }} />
            <button type="submit" className="button" disabled={!!waiting || !text.trim()}>Send</button>
          </form>
        )}
        {!!messages.length && !waiting && <button type="button" className="link" onClick={() => update((m) => ({ chats: { ...m.chats, [weekId]: [] } }))}>Clear this chat</button>}
        {ask && <p className="hint">The number check makes sure that each number exists in your reports. It cannot check everything a sentence says, so use the charts to confirm. Questions are sent to the AI service; do not write private information.</p>}
      </section>
      <section className="band about-band"><AboutNumbers /></section>
    </>
  );
}
