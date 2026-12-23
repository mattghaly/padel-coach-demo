"use client";
// The app's memory in this browser (local storage): chosen week, things to work on, and the chats.
import { useSyncExternalStore } from "react";
import type { ChatResult } from "./chat";
import { LIBRARY } from "./library";
import { WEEKS } from "./measures";

export type SavedMessage = { role: "user" | "assistant"; content: string; status?: ChatResult["status"] | "prepared" };
export type Memory = { weekId: string; focus: { item: string; weekId: string }[]; chats: Record<string, SavedMessage[]> };

const KEY = "padeformance-v1";
const START: Memory = { weekId: WEEKS[WEEKS.length - 1].id, focus: [], chats: {} };
let memory: Memory | null = null;
const listeners = new Set<() => void>();

function clean(raw: unknown): Memory {
  const m = (raw ?? {}) as Partial<Memory>;
  const isWeek = (id: unknown): id is string => WEEKS.some((w) => w.id === id);
  const chats = Object.entries(m.chats && typeof m.chats === "object" ? m.chats : {}).filter(([id, c]) => isWeek(id) && Array.isArray(c));
  return {
    weekId: isWeek(m.weekId) ? m.weekId : START.weekId,
    focus: Array.isArray(m.focus) ? m.focus.filter((f) => isWeek(f?.weekId) && LIBRARY.some((i) => i.id === f.item)) : [],
    chats: Object.fromEntries(chats.map(([id, c]) => [id, c.filter((x) => typeof x?.content === "string" && (x.role === "user" || x.role === "assistant"))])),
  };
}

function read(): Memory {
  if (!memory) {
    try {
      memory = clean(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    } catch {
      memory = START;
    }
  }
  return memory;
}

export function update(change: (m: Memory) => Partial<Memory>) {
  memory = { ...read(), ...change(read()) };
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch {
    // Storage is full or blocked: the app keeps working, it only forgets after closing.
  }
  listeners.forEach((l) => l());
}

export const useMemory = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    read,
    () => START,
  );

export const toggleFocus = (item: string, weekId: string) =>
  update((m) => ({ focus: m.focus.some((f) => f.item === item) ? m.focus.filter((f) => f.item !== item) : [...m.focus, { item, weekId }] }));

export const forgetEverything = () => update(() => START);
