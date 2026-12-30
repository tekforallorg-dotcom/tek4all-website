"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUp, X } from "lucide-react";
import { BotHead } from "@/components/bot/BotHead";
import "./bot.css";

interface Message {
  role: "user" | "assistant";
  content: string;
  /** Shown to the visitor but never sent back as conversation history. */
  notice?: boolean;
}

const STARTERS = ["What programmes do you run?", "How do I join the trainer pool?", "How can my company partner with you?"];
const MAX_CHARS = 400;

/** Renders the few marks the assistant uses. Only links to this site become links. */
function RichText({ text }: { text: string }) {
  const inline = (line: string): ReactNode[] =>
    line.split(/(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*)/g).map((part, i) => {
      const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
      if (link) {
        return /^\/(?!\/)/.test(link[2]) ? (
          <Link key={i} href={link[2]} className="font-medium underline underline-offset-[3px]">{link[1]}</Link>
        ) : (
          <Fragment key={i}>{link[1]}</Fragment>
        );
      }
      return part.startsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>;
    });

  return (
    <div className="space-y-2">
      {text.trim().split(/\n+/).map((line, i) =>
        /^\s*[-*] /.test(line) ? (
          <p key={i} className="relative pl-4 before:absolute before:left-0.5 before:top-[0.62em] before:h-1 before:w-1 before:rounded-full before:bg-current">
            {inline(line.replace(/^\s*[-*] /, ""))}
          </p>
        ) : (
          <p key={i}>{inline(line)}</p>
        ),
      )}
    </div>
  );
}

export function Tek4Bot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) inputRef.current?.focus();
    else if (wasOpen.current) launcherRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [messages, busy, open]);

  const send = async (question: string) => {
    const content = question.trim();
    if (!content || busy || content.length > MAX_CHARS) return;
    const asked: Message[] = [...messages, { role: "user", content }];
    setMessages(asked);
    setDraft("");
    setBusy(true);
    setAnnouncement("");

    // Keep the last few whole exchanges; the server requires a visitor message first.
    const history = asked.filter((m) => !m.notice).slice(-9);
    while (history[0]?.role === "assistant") history.shift();

    let answer = "";
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content: content.slice(0, 1500) })) }),
      });
      if (!res.ok || !res.body) {
        const { error } = (await res.json().catch(() => ({}))) as { error?: string };
        const text = error ?? "Something went wrong. Please try again.";
        setMessages([...asked, { role: "assistant", content: text, notice: true }]);
        setAnnouncement(text);
        return;
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += value;
        setMessages([...asked, { role: "assistant", content: answer }]);
      }
      setAnnouncement(answer.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"));
    } catch {
      const text = "The connection dropped. Please try again.";
      setMessages([...asked, { role: "assistant", content: answer || text, notice: !answer }]);
      setAnnouncement(text);
    } finally {
      setBusy(false);
    }
  };

  const waiting = busy && messages[messages.length - 1]?.role === "user";

  if (!open) {
    return (
      <button ref={launcherRef} type="button" className="bot-launcher" onClick={() => setOpen(true)} aria-label="Ask the Tek4All assistant">
        <BotHead hanging size={72} className="h-full w-full" />
        <span className="bot-label" aria-hidden="true">Ask Tek4All</span>
      </button>
    );
  }

  return (
    <section
      className="bot-panel pop-in"
      role="dialog"
      aria-label="Tek4All assistant"
      onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
    >
      <header className="bot-panel-head">
        <BotHead size={66} thinking={busy} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold tracking-tight font-heading">Tek4All assistant</p>
          <p className="text-[13px] text-white/70">AI answers about our work</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close assistant"
          className="flex h-11 w-11 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:!outline-white"
        >
          <X size={19} />
        </button>
      </header>

      <div ref={logRef} className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-gradient-to-b from-soft-white to-white px-4 py-5 text-[15px] leading-relaxed">
        <div className="max-w-[88%] rounded-[18px] rounded-tl-md border border-pale-silver bg-white px-4 py-3 text-graphite">
          Hello. Ask me about our programmes, partnering with us, or joining the trainer pool.
        </div>
        {messages.map((m, i) => (
          <div
            key={i}
            className={`w-fit max-w-[88%] break-words rounded-[18px] px-4 py-3 ${
              m.role === "user" ? "ml-auto rounded-br-md bg-matte-black text-white" : "rounded-tl-md border border-pale-silver bg-white text-graphite"
            }`}
          >
            {m.role === "user" ? m.content : <RichText text={m.content} />}
          </div>
        ))}
        {waiting && <p className="px-1 text-sm text-dark-steel">Thinking</p>}
        {messages.length === 0 && (
          <div className="flex flex-col items-start gap-2 pt-1">
            {STARTERS.map((s) => (
              <button key={s} type="button" className="chip !px-4 text-left" onClick={() => send(s)}>{s}</button>
            ))}
          </div>
        )}
      </div>
      <p className="sr-only" role="status">{busy ? "Thinking" : announcement}</p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
        className="border-t border-pale-silver p-3"
      >
        <div className="flex items-end gap-2">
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
            placeholder="Ask a question"
            className="field !min-h-0 max-h-28 !resize-none !py-[11px] [field-sizing:content]"
          />
          <button type="submit" disabled={busy || !draft.trim()} aria-label="Send" className="btn btn-primary !h-12 !w-12 shrink-0 !p-0">
            <ArrowUp size={19} />
          </button>
        </div>
        <p className="px-1 pt-2 text-xs leading-snug text-dark-steel">AI can be wrong. Please do not share personal details here.</p>
      </form>
    </section>
  );
}
