import type { Metadata } from "next";
import { ChatView } from "@/components/chat-view";

export const metadata: Metadata = { title: "Ask the coach" };
export default function Page() {
  return <ChatView />;
}
