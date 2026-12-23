import "@fontsource-variable/archivo/wdth.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Shell } from "@/components/shell";

export const metadata: Metadata = {
  title: { default: "Padeformance", template: "%s | Padeformance" },
  description: "A demo padel coach that works from court position only. All sessions are invented demo data.",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { themeColor: "#1a45c2" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><Shell>{children}</Shell></body></html>;
}
