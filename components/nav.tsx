"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [["/", "Session"], ["/progress", "Progress"], ["/chat", "Ask the coach"], ["/library", "Advice library"]] as const;

export function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Pages">
      {PAGES.map(([href, name]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{name}</Link>
      ))}
    </nav>
  );
}
