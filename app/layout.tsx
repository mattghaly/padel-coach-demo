import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Nav } from "@/components/nav";
import { INVENTED_NOTICE } from "@/lib/sessions";

export const metadata: Metadata = {
  title: { default: "Zone Coach", template: "%s | Zone Coach" },
  description: "A demo padel coach that works from court position only. All sessions are invented demo data.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#123a73" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <p className="notice">{INVENTED_NOTICE}</p>
        <header className="top">
          <Link href="/" className="brand">
            <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
              <rect x="1" y="1" width="22" height="22" rx="2" fill="#257de0" />
              <path d="M1 9h22M12 9v14" stroke="#fff" strokeWidth="1.5" />
              <circle cx="16.5" cy="5" r="2.2" fill="#e3f04a" />
            </svg>
            Zone Coach
          </Link>
          <Nav />
        </header>
        <main id="main">{children}</main>
        <footer>
          <p>Zone Coach is a demo. It knows where a player stood, and nothing else. {INVENTED_NOTICE}</p>
        </footer>
      </body>
    </html>
  );
}
