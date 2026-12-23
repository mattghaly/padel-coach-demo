"use client";
// GSAP (the animation library) set up in one place, plus small animated pieces that many pages use.
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { usePathname } from "next/navigation";
import { Fragment, useRef } from "react";

if (typeof window !== "undefined") gsap.registerPlugin(useGSAP, ScrollTrigger, DrawSVGPlugin, MotionPathPlugin);
gsap.config({ nullTargetWarn: false });
export { gsap, ScrollTrigger, useGSAP };

/** False when the person asked their device for less motion. Then everything is shown in its final state. */
export const motionOK = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** A number that counts up when it comes into view, and glides to a new value when the week changes. */
export function Num({ value, digits = 0 }: { value: number; digits?: number }) {
  const el = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  useGSAP(() => {
    if (!motionOK() || !el.current) return;
    const n = { v: shown.current };
    const write = () => { shown.current = n.v; if (el.current) el.current.textContent = n.v.toFixed(digits); };
    write();
    gsap.to(n, { v: value, duration: 1.1, ease: "power3.out", onUpdate: write, onComplete: () => { n.v = value; write(); }, scrollTrigger: { trigger: el.current, start: "top 95%", once: true } });
  }, { dependencies: [value, digits] });
  return <span ref={el} className="num">{value.toFixed(digits)}</span>;
}

/** A page title whose words rise from behind a line. */
export function Title({ text }: { text: string }) {
  const el = useRef<HTMLHeadingElement>(null);
  useGSAP(() => {
    if (motionOK()) gsap.from("i", { yPercent: 115, rotation: 6, duration: 0.9, ease: "power4.out", stagger: 0.07, delay: 0.25 });
  }, { scope: el, dependencies: [text], revertOnUpdate: true });
  return (
    <h1 ref={el} aria-label={text}>
      {text.split(" ").map((w, i) => <Fragment key={`${w}${i}`}><span aria-hidden="true"><i>{w}</i></span>{" "}</Fragment>)}
    </h1>
  );
}

/** Four court lanes that sweep away when a page opens. */
export function PageWipe() {
  const path = usePathname();
  const el = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (!motionOK()) return;
    gsap.fromTo(el.current!.children, { scaleY: 1 }, { scaleY: 0, duration: 0.7, ease: "power4.inOut", stagger: 0.07 });
  }, { dependencies: [path] });
  return <div ref={el} className="wipe" aria-hidden="true"><b /><b /><b /><b /></div>;
}
