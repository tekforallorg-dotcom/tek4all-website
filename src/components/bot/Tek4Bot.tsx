"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowRight, ArrowUp, RotateCcw, Square, X } from "lucide-react";
import { BotHead, type BotMood } from "@/components/bot/BotHead";
import { RichText } from "@/components/bot/RichText";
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

const STARTERS = ["What programmes do you run?", "How do I join the trainer pool?", "How can my company partner with you?"];
const MAX_CHARS = 400;
const PHONE = "(max-width: 480px)";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function Tek4Bot() {
  const [open, setOpen] = useState(false);
  const [greeting, setGreeting] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [away, setAway] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const gazeRef = useRef<SVGGElement>(null);
  const request = useRef<AbortController | null>(null);
  const pinned = useRef(true);
  const seen = useRef({ top: 0, view: 0, full: 0 });
  const wasOpen = useRef(false);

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

  useEffect(() => {
    if (!greeting) return;
    const t = setTimeout(() => setGreeting(false), 1100);
    return () => clearTimeout(t);
  }, [greeting]);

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
        gazeRef.current.style.transform = `translate(${(dx * reach * 7).toFixed(1)}px, ${(dy * reach * 6).toFixed(1)}px)`;
      });
    };
    window.addEventListener("pointermove", look, { passive: true });
    return () => {
      window.removeEventListener("pointermove", look);
      cancelAnimationFrame(frame);
    };
  }, [open]);

  // Keeps the card above a phone keyboard, and keeps the page still while the card is scrolled.
  useEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    const view = window.visualViewport;
    const fit = () => {
      if (!view || view.scale > 1.01) return;
      const hidden = Math.max(0, window.innerHeight - view.height - view.offsetTop);
      panel.style.setProperty("--keyboard", `${hidden}px`);
      panel.style.setProperty("--room", `${view.height}px`);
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
    };

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content: content.slice(0, 1500) })) }),
        signal: control.signal,
      });
      if (!res.ok || !res.body) {
        const { error } = (await res.json().catch(() => ({}))) as { error?: string };
        fail(error ?? "Something went wrong. Please try again.", res.status >= 500 && res.status !== 503);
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
      if (!complete) fail("That answer was cut short.", true);
      else setAnnouncement(received.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"));
    } catch {
      if (control.signal.aborted) {
        if (!received.trim()) setMessages([...asked, { role: "assistant", content: "Stopped.", notice: true }]);
        setAnnouncement("Stopped.");
      } else fail(received.trim() ? "That answer was cut short." : "The connection dropped. Please try again.", true);
    } finally {
      setBusy(false);
      request.current = null;
    }
  };

  const waiting = busy && messages[messages.length - 1]?.role === "user";
  const mood: BotMood = waiting ? "thinking" : busy ? "talking" : greeting ? "happy" : "idle";
  const left = MAX_CHARS - draft.length;

  return (
    <>
      <button
        ref={launcherRef}
        type="button"
        className="bot-launcher"
        data-hidden={open}
        inert={open}
        onClick={() => {
          setOpen(true);
          setGreeting(true);
        }}
        aria-label="Ask the Tek4All assistant"
        aria-expanded={open}
      >
        <BotHead size={64} gazeRef={gazeRef} />
        <span className="bot-label" aria-hidden="true">Ask Tek4All</span>
      </button>

      <section
        ref={panelRef}
        className="bot-panel"
        data-open={open}
        inert={!open}
        role="dialog"
        aria-label="Tek4All assistant"
        tabIndex={-1}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      >
        <header className="bot-panel-head">
          <BotHead size={62} mood={mood} />
          <div className="min-w-0 flex-1">
            <p className="font-heading text-[17px] font-semibold leading-tight tracking-tight">Ask Tek4All</p>
            <p className="mt-0.5 text-[13px] leading-tight text-white/70">{waiting ? "Thinking" : busy ? "Answering" : "AI assistant"}</p>
          </div>
          {messages.length > 0 && !busy && (
            <button type="button" className="bot-icon" aria-label="Start a new conversation" onClick={() => { setMessages([]); settleFocus(); }}>
              <RotateCcw size={17} />
            </button>
          )}
          <button type="button" className="bot-icon" aria-label="Close assistant" onClick={() => setOpen(false)}>
            <X size={19} />
          </button>
        </header>

        <div className="bot-body">
          <div
            ref={logRef}
            className="bot-log"
            role="region"
            aria-label="Conversation"
            tabIndex={0}
            onScroll={onScroll}
            onClick={(e) => {
              // On a phone the card covers the page a link opens.
              if ((e.target as Element).closest("a") && window.matchMedia(PHONE).matches) setOpen(false);
            }}
          >
            <div className="bot-msg" data-from="bot">Hello. Ask me about our programmes, partnering with us, or joining the trainer pool.</div>
            {messages.map((m, i) => (
              <div key={i} className="bot-msg" data-from={m.role === "user" ? "you" : "bot"}>
                {m.role === "user" ? m.content : <RichText text={m.content} live={busy && i === messages.length - 1} />}
                {m.retry && !busy && (
                  <button type="button" className="bot-pick mt-3" onClick={() => send(m.retry!)}><RotateCcw size={14} aria-hidden /> Try again</button>
                )}
              </div>
            ))}
            {waiting && <div className="bot-msg" data-from="bot"><span className="bot-dots" aria-hidden="true"><i /><i /><i /></span></div>}
            {messages.length === 0 && open &&
              STARTERS.map((s, i) => (
                <button key={s} type="button" className="bot-pick" style={{ animationDelay: `${120 + i * 50}ms` }} onClick={() => send(s)}>
                  {s}<ArrowRight size={14} aria-hidden />
                </button>
              ))}
          </div>
          <button type="button" className="bot-latest" data-show={away} inert={!away} onClick={toLatest} aria-label="Go to the latest message">
            <ArrowDown size={18} />
          </button>
        </div>
        <p className="sr-only" role="status">{waiting ? "Thinking" : announcement}</p>

        <form
          className="bot-form"
          onSubmit={(e) => {
            e.preventDefault();
            send(draft);
          }}
        >
          <div className="bot-box">
            <label htmlFor="bot-question" className="sr-only">Your question</label>
            <textarea
              id="bot-question"
              ref={inputRef}
              rows={1}
              maxLength={MAX_CHARS}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send(draft);
                }
              }}
              enterKeyHint="send"
              placeholder="Ask about Tek4All"
            />
            {busy ? (
              <button type="button" className="bot-send" aria-label="Stop answering" onClick={() => { request.current?.abort(); settleFocus(); }}><Square size={14} fill="currentColor" /></button>
            ) : (
              <button type="submit" className="bot-send" aria-label="Send" disabled={!draft.trim()}><ArrowUp size={19} /></button>
            )}
          </div>
          <p className="bot-note">{left < 80 ? `${left} characters left.` : "AI can be wrong. Please do not share personal details."}</p>
        </form>
      </section>
    </>
  );
}
