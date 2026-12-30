"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BotIcon } from "@/components/bot/BotIcons";
import { BubbleFrame } from "@/components/bot/BubbleFrame";
import { Buddy, BuddyHead, type BuddyMood } from "@/components/bot/Buddy";
import { LanguagePicker } from "@/components/bot/LanguagePicker";
import { RichText } from "@/components/bot/RichText";
import { useBuddyActs } from "@/components/bot/useBuddyActs";
import { useLanguage } from "@/components/bot/useLanguage";
import { BOT_STRINGS, type BotStrings } from "@/lib/ai/botStrings";
import { ANSWER_END } from "@/lib/ai/chatProtocol";
import "./bot.css";

interface Message {
  role: "user" | "assistant";
  content: string;
  /** Shown to the visitor but never sent back as conversation history. */
  notice?: boolean;
  /** The question to offer again after a failure. */
  retry?: string;
}

const MAX_CHARS = 400;
const PHONE = "(max-width: 480px)";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The curved corner that makes a card read as speech. */
const Tail = () => (
  <svg className="bot-tail" viewBox="0 0 26 22" width="26" height="22" aria-hidden="true"><path d="M10 0c0 9-2 16-9.4 19.6-.9.5-.7 1.7.4 1.8C8.5 22.2 15 20.5 20 16.5L26 0z" /></svg>
);

export function Tek4Bot() {
  const [lang, setLang] = useLanguage();
  const t = BOT_STRINGS[lang];
  const [open, setOpen] = useState(false);
  const [settled, setSettled] = useState(false);
  const [typing, setTyping] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [away, setAway] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [act, play] = useBuddyActs(open, busy || typing);
  const rootRef = useRef<HTMLDivElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const gazeRef = useRef<SVGGElement>(null);
  const request = useRef<AbortController | null>(null);
  const pinned = useRef(true);
  const seen = useRef({ top: 0, view: 0, full: 0 });
  const wasOpen = useRef(false);
  const lastWave = useRef(0);

  // Buttons here come and go, so focus moves somewhere that stays; otherwise Escape and typing stop working.
  // On touch screens focusing the box would throw the keyboard over the conversation.
  const settleFocus = () => {
    const target = window.matchMedia("(pointer: coarse)").matches ? panelRef.current : inputRef.current;
    target?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (open) settleFocus();
    else if (wasOpen.current) launcherRef.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);

  // Once he has arrived he stays glued to the window, even if its height changes.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => setSettled(true), 620);
    return () => {
      clearTimeout(t);
      setSettled(false);
    };
  }, [open]);

  useEffect(() => {
    if (!typing) return;
    const t = setTimeout(() => setTyping(false), 700);
    return () => clearTimeout(t);
  }, [typing, draft]);

  useEffect(() => play("wave", 1400), [play]);

  const greet = () => {
    if (open || Date.now() - lastWave.current < 8000) return;
    lastWave.current = Date.now();
    play("wave");
  };

  const show = () => {
    setOpen(true);
    play("land", 430);
    play("wave", 850);
  };
  const hide = () => {
    setOpen(false);
    play("land", 320);
  };

  useEffect(() => () => request.current?.abort(), []);

  // Closed, the character looks towards the pointer.
  useEffect(() => {
    if (open || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let frame = 0;
    const look = (e: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const box = launcherRef.current?.getBoundingClientRect();
        if (!box || !gazeRef.current) return;
        const dx = e.clientX - (box.left + box.width / 2);
        const dy = e.clientY - (box.top + box.height / 2);
        const reach = Math.min(1, Math.hypot(dx, dy) / 260) / (Math.hypot(dx, dy) || 1);
        gazeRef.current.style.transform = `translate(${(dx * reach * 5).toFixed(1)}px, ${(dy * reach * 4).toFixed(1)}px)`;
      });
    };
    window.addEventListener("pointermove", look, { passive: true });
    const gaze = gazeRef.current;
    return () => {
      if (gaze) gaze.style.transform = "";
      window.removeEventListener("pointermove", look);
      cancelAnimationFrame(frame);
    };
  }, [open]);

  // On a phone he tucks half out of the way while someone reads down the page, and leans back in when they stop to look up.
  useEffect(() => {
    let last = window.scrollY;
    const onPageScroll = () => {
      const y = Math.max(0, window.scrollY);
      if (Math.abs(y - last) < 12) return;
      rootRef.current?.toggleAttribute("data-tucked", y > last && y > 200);
      last = y;
    };
    window.addEventListener("scroll", onPageScroll, { passive: true });
    return () => window.removeEventListener("scroll", onPageScroll);
  }, []);

  // Keeps the card above a phone keyboard, and keeps the page still while the card is scrolled.
  useEffect(() => {
    const panel = panelRef.current;
    const root = rootRef.current;
    if (!open || !panel || !root) return;
    const view = window.visualViewport;
    const fit = () => {
      if (!view || view.scale > 1.01) return;
      const hidden = Math.max(0, window.innerHeight - view.height - view.offsetTop);
      root.style.setProperty("--keyboard", `${hidden}px`);
      root.style.setProperty("--room", `${view.height}px`);
      root.toggleAttribute("data-compact", view.height < 520);
    };
    const hold = (e: Event) => {
      if ((e as WheelEvent).ctrlKey || (e as TouchEvent).touches?.length > 1) return;
      const scrolls = [logRef.current, inputRef.current].some((el) => el?.contains(e.target as Node) && el.scrollHeight > el.clientHeight + 1);
      if (!scrolls && e.cancelable) e.preventDefault();
    };
    fit();
    view?.addEventListener("resize", fit);
    view?.addEventListener("scroll", fit);
    panel.addEventListener("wheel", hold, { passive: false });
    panel.addEventListener("touchmove", hold, { passive: false });
    return () => {
      view?.removeEventListener("resize", fit);
      view?.removeEventListener("scroll", fit);
      panel.removeEventListener("wheel", hold);
      panel.removeEventListener("touchmove", hold);
    };
  }, [open]);

  // Follows the answer only while the visitor is at the end of the conversation.
  const follow = () => {
    const log = logRef.current;
    if (!log || !pinned.current) return;
    log.scrollTop = log.scrollHeight;
    seen.current = { top: log.scrollTop, view: log.clientHeight, full: log.scrollHeight };
  };

  useIsoLayoutEffect(follow, [messages, busy, open]);

  // A phone keyboard or a turned screen changes the card's height; the latest message stays in view.
  useEffect(() => {
    const watch = new ResizeObserver(follow);
    watch.observe(logRef.current!);
    return () => watch.disconnect();
  }, []);

  const onScroll = () => {
    const { scrollTop: top, clientHeight: view, scrollHeight: full } = logRef.current!;
    const gap = full - view - top;
    // Only an upward move in an unchanged card is the visitor's own; the rest is the layout shifting.
    const movedUp = top < seen.current.top - 1 && view === seen.current.view && full >= seen.current.full;
    if (gap < 12) pinned.current = true;
    else if (movedUp) pinned.current = false;
    seen.current = { top, view, full };
    setAway(!pinned.current && gap > 60);
  };

  const toLatest = () => {
    pinned.current = true;
    setAway(false);
    settleFocus();
    const smooth = window.matchMedia("(prefers-reduced-motion: no-preference)").matches && !busy;
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: smooth ? "smooth" : "auto" });
  };

  const send = async (question: string) => {
    const content = question.trim();
    if (!content || busy || content.length > MAX_CHARS) return;
    // Trying again picks up from the question already on screen, without the failed answer.
    const again = messages[messages.length - 1]?.retry === content;
    const asked: Message[] = again
      ? messages.slice(0, messages.findLastIndex((m) => m.role === "user") + 1)
      : [...messages.filter((m) => !m.retry), { role: "user", content }];
    pinned.current = true;
    setAway(false);
    // Someone typing on a phone keeps their keyboard; everyone else lands somewhere stable.
    if (document.activeElement !== inputRef.current) settleFocus();
    setMessages(asked);
    setDraft("");
    setBusy(true);
    setAnnouncement("");

    // Keep the last few whole exchanges; the server requires a visitor message first.
    const history = asked.filter((m) => !m.notice).slice(-9);
    while (history[0]?.role === "assistant") history.shift();

    const control = new AbortController();
    request.current = control;
    let received = "";
    let finished = false;
    let complete = false;
    const fail = (text: string, offerRetry: boolean) => {
      const partial: Message[] = received.trim() ? [{ role: "assistant", content: received }] : [];
      setMessages([...asked, ...partial, { role: "assistant", content: text, notice: true, retry: offerRetry ? content : undefined }]);
      setAnnouncement(text);
      play("droop");
    };

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, messages: history.map(({ role, content }) => ({ role, content: content.slice(0, 1500) })) }),
        signal: control.signal,
      });
      if (!res.ok || !res.body) {
        const { code } = (await res.json().catch(() => ({}))) as { code?: keyof BotStrings };
        fail(code && typeof t[code] === "string" ? t[code] : t.generic, res.status >= 500 && res.status !== 503);
        return;
      }

      // Text arrives in uneven lumps, so it is shown at an even pace that speeds up when it falls behind.
      const steady = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;
      let shown = 0;
      const drawn = new Promise<void>((resolve) => {
        const draw = () => {
          const behind = received.length - shown;
          if (behind > 0) {
            shown += steady && !document.hidden && !control.signal.aborted ? Math.max(1, Math.ceil(behind / 16)) : behind;
            const done = finished && shown >= received.length;
            setMessages([...asked, { role: "assistant", content: received.slice(0, shown) }]);
            if (done) return resolve();
          } else if (finished) return resolve();
          if (document.hidden) setTimeout(draw, 80);
          else requestAnimationFrame(draw);
        };
        draw();
      });
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          complete = value.endsWith(ANSWER_END);
          received += complete ? value.slice(0, -ANSWER_END.length) : value;
        }
      } finally {
        finished = true;
        await drawn;
      }
      if (!complete) fail(t.cutShort, true);
      else {
        setAnnouncement(received.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"));
        play("nod");
      }
    } catch {
      if (control.signal.aborted) {
        if (!received.trim()) setMessages([...asked, { role: "assistant", content: t.stopped, notice: true }]);
        setAnnouncement(t.stopped);
      } else fail(received.trim() ? t.cutShort : t.dropped, true);
    } finally {
      setBusy(false);
      request.current = null;
    }
  };

  const waiting = busy && messages[messages.length - 1]?.role === "user";
  const mood: BuddyMood = waiting ? "thinking" : busy ? "answering" : open && typing ? "typing" : "idle";
  const left = MAX_CHARS - draft.length;

  return (
    <div ref={rootRef} className="bot-root" data-open={open} data-settled={open && settled} lang={lang}>
      <button
        ref={launcherRef}
        type="button"
        className="bot-launcher"
        inert={open}
        onClick={show}
        onPointerEnter={(e) => e.pointerType === "mouse" && greet()}
        aria-label={t.open}
        aria-expanded={open}
      >
        <span className="bot-label" aria-hidden="true">{t.ask}</span>
      </button>

      <section
        ref={panelRef}
        className="bot-panel"
        inert={!open}
        role="dialog"
        aria-label={t.idle}
        tabIndex={-1}
        onKeyDown={(e) => e.key === "Escape" && hide()}
      >
        <BubbleFrame />
        <header className="bot-bar">
          <BuddyHead />
          <div className="min-w-0 flex-1">
            <p className="bot-title">{t.ask}</p>
            <p className="bot-status">{waiting ? t.thinking : busy ? t.answering : t.idle}</p>
          </div>
          <LanguagePicker lang={lang} label={t.language} onChange={setLang} />
          {messages.length > 0 && !busy && (
            <button type="button" className="bot-icon" aria-label={t.newChat} title={t.newChat} onClick={() => { setMessages([]); settleFocus(); }}>
              <BotIcon name="compose" size={18} />
            </button>
          )}
          <button type="button" className="bot-icon" aria-label={t.close} title={t.close} onClick={hide}>
            <BotIcon name="close" size={18} />
          </button>
        </header>

        <div className="bot-body">
          <div
            ref={logRef}
            className="bot-log"
            role="region"
            aria-label={t.conversation}
            tabIndex={0}
            onScroll={onScroll}
            onClick={(e) => {
              // On a phone the card covers the page a link opens.
              if ((e.target as Element).closest("a") && window.matchMedia(PHONE).matches) hide();
            }}
          >
            <div className="bot-msg" data-from="bot" data-last={messages[0]?.role !== "assistant"}>{t.greeting}<Tail /></div>
            {messages.map((m, i) => (
              <div key={i} className="bot-msg" data-from={m.role === "user" ? "you" : "bot"} data-last={messages[i + 1]?.role !== m.role}>
                {m.role === "user" ? m.content : <RichText text={m.content} live={busy && i === messages.length - 1} />}
                {m.retry && !busy && (
                  <button type="button" className="bot-pick mt-3" onClick={() => send(m.retry!)}><BotIcon name="retry" size={16} /> {t.tryAgain}</button>
                )}
                <Tail />
              </div>
            ))}
            {waiting && <div className="bot-msg" data-from="bot" data-last="true"><span className="bot-dots" aria-hidden="true"><i /><i /><i /></span><Tail /></div>}
            {messages.length === 0 && open && (
              <div className="bot-picks">
                {t.starters.map((s, i) => (
                  <button key={i} type="button" className="bot-pick" style={{ animationDelay: `${260 + i * 50}ms` }} onClick={() => send(s)}>
                    {s}<BotIcon name="next" size={16} />
                  </button>
                ))}
              </div>
            )}
          </div>
          <button type="button" className="bot-latest" data-show={away} inert={!away} onClick={toLatest} aria-label={t.latest}>
            <BotIcon name="down" size={18} />
          </button>
        </div>
        <p className="sr-only" role="status">{waiting ? t.thinking : announcement}</p>

        <form
          className="bot-form"
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
        >
          <div className="bot-box">
            <label htmlFor="bot-question" className="sr-only">{t.question}</label>
            <textarea
              id="bot-question"
              ref={inputRef}
              rows={1}
              maxLength={MAX_CHARS}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setTyping(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send(draft);
                }
              }}
              enterKeyHint="send"
              placeholder={t.placeholder}
            />
            {busy ? (
              <button type="button" className="bot-send" aria-label={t.stop} onClick={() => { request.current?.abort(); settleFocus(); }}><BotIcon name="stop" /></button>
            ) : (
              <button type="submit" className="bot-send" aria-label={t.send} disabled={!draft.trim()}><BotIcon name="send" /></button>
            )}
          </div>
          <p className="bot-note">{left < 80 ? `${left} ${t.charsLeft}.` : t.note}</p>
        </form>
      </section>

      <Buddy pose={open ? "hang" : "stand"} mood={mood} act={act} gazeRef={gazeRef} />
    </div>
  );
}
