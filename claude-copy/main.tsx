import "@fontsource-variable/archivo/wdth.css";
import "../app/globals.css";
import { useLayoutEffect } from "react";
import { createRoot } from "react-dom/client";
import { ChatView } from "../components/chat-view";
import { LibraryView } from "../components/library-view";
import { ProgressView } from "../components/progress-view";
import { SessionView } from "../components/session-view";
import { Shell } from "../components/shell";
import { usePathname } from "./router";

function App() {
  const path = usePathname();
  useLayoutEffect(() => { if (location.hash !== "#main") window.scrollTo(0, 0); }, [path]);
  const Page = { "/progress": ProgressView, "/chat": ChatView, "/library": LibraryView }[path] ?? SessionView;
  return <Shell><Page key={path} /></Shell>;
}
createRoot(document.getElementById("root")!).render(<App />);
