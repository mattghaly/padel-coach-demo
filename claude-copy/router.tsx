// A very small stand-in for the Next.js links and paths. Pages are #progress, #chat and #library.
import { useSyncExternalStore } from "react";

const PAGES = ["progress", "chat", "library"];
const read = () => { const p = location.hash.slice(1); return PAGES.includes(p) ? `/${p}` : "/"; };
const listen = (l: () => void) => { window.addEventListener("hashchange", l); return () => window.removeEventListener("hashchange", l); };
export const usePathname = () => useSyncExternalStore(listen, read);
export default function Link({ href, ...rest }: { href: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={`#${href.slice(1) || "session"}`} {...rest} />;
}
