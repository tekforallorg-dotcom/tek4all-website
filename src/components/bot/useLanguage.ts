"use client";

import { useSyncExternalStore } from "react";
import { BOT_LANGS, type BotLang } from "@/lib/ai/botStrings";

const KEY = "t4a-bot-lang";
const listeners = new Set<() => void>();
let chosen: BotLang | null = null;

const read = (): BotLang => {
  if (chosen) return chosen;
  try {
    const saved = localStorage.getItem(KEY) as BotLang | null;
    if (saved && BOT_LANGS.includes(saved)) return saved;
  } catch {} // Storage can be blocked; English still works.
  return "en";
};

const subscribe = (notify: () => void) => {
  listeners.add(notify);
  return () => void listeners.delete(notify);
};

export function useLanguage(): [BotLang, (lang: BotLang) => void] {
  const lang = useSyncExternalStore(subscribe, read, () => "en" as const);
  const choose = (next: BotLang) => {
    chosen = next;
    try {
      localStorage.setItem(KEY, next);
    } catch {}
    listeners.forEach((notify) => notify());
  };
  return [lang, choose];
}
