"use client";
import { useRef } from "react";
import { LIBRARY, SOURCES } from "@/lib/library";
import { Sources } from "./advice";
import { gsap, motionOK, ScrollTrigger, Title, useGSAP } from "./motion";

export function LibraryView() {
  const own = LIBRARY.filter((i) => !i.sources.length).length;
  const el = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (!motionOK()) return;
    ScrollTrigger.batch(".library article", { start: "top 96%", once: true, onEnter: (b) => gsap.from(b, { rotationX: -50, y: 40, transformOrigin: "50% 100%", transformPerspective: 900, duration: 0.7, ease: "power3.out", stagger: 0.07, clearProps: "transform" }) });
  }, { scope: el });
  return (
    <div ref={el}>
      <section className="band court-band chat-top">
        <Title text={`${LIBRARY.length} ideas and drills, all with a label`} />
        <p>All advice in this app comes from this list. {LIBRARY.length - own} items have a source. The other {own} are coaching suggestions with no research behind them.</p>
      </section>
      <section className="band">
        <div className="library">
          {LIBRARY.map((i) => (
            <article key={i.id}>
              <h2>{i.title}</h2>
              <p><span className="kind">{i.type}:</span> {i.text}</p>
              <Sources item={i} />
            </article>
          ))}
        </div>
      </section>
      <section className="band ball-band source-list">
        <h2>Sources</h2>
        <p>The studies looked at national-level, professional or tournament players, so the results may not fit every club player. LTA Padel is the padel section of the Lawn Tennis Association, which governs tennis and padel in Great Britain.</p>
        <ul>{SOURCES.map((s) => <li key={s.id}>{s.full} <a href={s.url} target="_blank" rel="noreferrer">Open the source</a></li>)}</ul>
      </section>
    </div>
  );
}
