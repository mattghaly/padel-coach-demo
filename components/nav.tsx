"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { gsap, motionOK, useGSAP } from "./motion";

const PAGES = [["/", "Session"], ["/progress", "Progress"], ["/chat", "Ask the coach"], ["/library", "Advice"]] as const;

/** The menu. A ball bounces to the page you open. */
export function Nav() {
  const path = usePathname();
  const nav = useRef<HTMLElement>(null);
  const ball = useRef<HTMLElement>(null);
  const placed = useRef(false);
  useGSAP((_ctx, safe) => {
    const place = (animate: boolean) => {
      const link = nav.current?.querySelector<HTMLElement>("[aria-current]");
      if (!link || !ball.current) return gsap.set(ball.current, { autoAlpha: 0 });
      const x = link.offsetLeft + link.offsetWidth / 2 - 5;
      if (!animate) return gsap.set(ball.current, { x, y: 0, autoAlpha: 1 });
      gsap.to(ball.current, { x, duration: 0.65, ease: "power1.inOut", autoAlpha: 1 });
      gsap.fromTo(ball.current, { y: 0 }, { keyframes: { y: [0, -26, 0, -9, 0], easeEach: "sine.inOut" }, duration: 0.85 });
    };
    place(placed.current && motionOK());
    placed.current = true;
    const onResize = safe!(() => place(false));
    window.addEventListener("resize", onResize);
    document.fonts?.ready.then(() => { if (!gsap.isTweening(ball.current)) onResize(); });
    return () => window.removeEventListener("resize", onResize);
  }, { dependencies: [path] });
  return (
    <nav ref={nav} aria-label="Pages">
      {PAGES.map(([href, name]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{name}</Link>)}
      <b ref={ball} className="nav-ball" aria-hidden="true" />
    </nav>
  );
}
