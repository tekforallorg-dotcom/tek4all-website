"use client";

import { useEffect, useRef, useState } from "react";
import { BotIcon } from "@/components/bot/BotIcons";
import { BOT_LANGS, LANG_NAMES, type BotLang } from "@/lib/ai/botStrings";

export function LanguagePicker({ lang, label, onChange }: { lang: BotLang; label: string; onChange: (lang: BotLang) => void }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    list.current?.focus({ preventScroll: true });
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  const show = () => {
    setActive(BOT_LANGS.indexOf(lang));
    setOpen(true);
  };
  const finish = (next?: BotLang) => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
    if (next) onChange(next);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const last = BOT_LANGS.length - 1;
    const moves: Record<string, number> = { ArrowDown: Math.min(last, active + 1), ArrowUp: Math.max(0, active - 1), Home: 0, End: last };
    if (e.key in moves) setActive(moves[e.key]);
    else if (e.key === "Enter" || e.key === " ") finish(BOT_LANGS[active]);
    else if (e.key === "Escape") {
      e.stopPropagation();
      finish();
    } else {
      if (e.key === "Tab") setOpen(false);
      return;
    }
    e.preventDefault();
  };

  return (
    <div ref={root} className="bot-lang">
      <button
        ref={button}
        type="button"
        className="bot-lang-pill"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${LANG_NAMES[lang].name}`}
        onClick={() => (open ? finish() : show())}
        onKeyDown={(e) => {
          if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
          e.preventDefault();
          show();
        }}
      >
        <BotIcon name="globe" size={16} />
        <span>{LANG_NAMES[lang].short}</span>
      </button>
      {open && (
        <ul ref={list} role="listbox" tabIndex={-1} aria-label={label} aria-activedescendant={`bot-lang-${BOT_LANGS[active]}`} className="bot-lang-list" onKeyDown={onKeyDown}>
          {BOT_LANGS.map((code, i) => (
            <li
              key={code}
              id={`bot-lang-${code}`}
              role="option"
              lang={code}
              aria-selected={code === lang}
              data-active={i === active}
              onPointerEnter={() => setActive(i)}
              onClick={() => finish(code)}
            >
              {LANG_NAMES[code].name}
              {code === lang && <BotIcon name="check" size={16} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
