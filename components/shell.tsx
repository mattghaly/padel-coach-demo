import Link from "next/link";
import { INVENTED_NOTICE } from "@/lib/sessions";
import { PageWipe } from "./motion";
import { Nav } from "./nav";

/** The frame around every page: notice, menu, page change animation and footer. */
export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <p className="notice">{INVENTED_NOTICE}</p>
      <header className="site-head">
        <Link href="/" className="brand">Padeformance</Link>
        <Nav />
      </header>
      <main id="main" tabIndex={-1}>{children}</main>
      <footer><p>Padeformance is a demo. It knows where a player stood, and nothing else. {INVENTED_NOTICE}</p></footer>
      <PageWipe />
    </>
  );
}
