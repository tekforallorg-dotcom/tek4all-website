import { Fragment, memo, type ReactNode } from "react";
import Link from "next/link";
import { BotIcon } from "@/components/bot/BotIcons";

const EMAIL = "impact@tekforall.org";
const LINK = /^\[([^\]]+)\]\(([^)\s]+)\)$/;

/** Hides marks whose other half has not arrived yet, so nothing flickers while an answer streams in. */
function settle(text: string) {
  let t = text.replace(/\[([^\]]*)(?:\]\(?[^)]*)?$/, (whole, label) => (LINK.test(whole) ? whole : label)).replace(/\*+$/, "");
  if ((t.match(/\*\*/g)?.length ?? 0) % 2) t = t.replace(/\*\*(?![\s\S]*\*\*)/, "");
  return t.replace(/\n[ \t]*(?:[-*]|\d+\.)?[ \t]*$/, "");
}

/** Only pages on this site and the Tek4All address become links. */
function target(url: string): string | null {
  const path = url.replace(/^https?:\/\/(?:www\.)?tekforall\.org(?=\/|$)/, "") || "/";
  if (/^\/(?!\/)/.test(path)) return path;
  return url === `mailto:${EMAIL}` ? url : null;
}

function inline(line: string): ReactNode[] {
  return line.split(/(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*|impact@tekforall\.org)/g).map((part, i) => {
    const link = part.match(LINK);
    if (link) {
      const href = target(link[2]);
      return href ? <Link key={i} href={href}>{link[1]}</Link> : <Fragment key={i}>{link[1]}</Fragment>;
    }
    if (part === EMAIL) return <a key={i} href={`mailto:${EMAIL}`}>{part}</a>;
    return part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i} className="font-semibold">{part.slice(2, -2)}</strong> : <Fragment key={i}>{part}</Fragment>;
  });
}

/** Renders the few marks the assistant uses. A link alone on its line becomes a button. */
export const RichText = memo(function RichText({ text, live = false }: { text: string; live?: boolean }) {
  const lines = (live ? settle(text) : text).split(/\n+/).map((l) => l.trim()).filter(Boolean);
  return (
    <div className="bot-text">
      {lines.map((raw, i) => {
        const line = raw.replace(/^#+\s*/, "");
        const alone = line.replace(/^[-*]\s+/, "").match(LINK);
        const href = alone && target(alone[2]);
        if (alone && href) {
          return <Link key={i} href={href} className="bot-link">{alone[1]}<BotIcon name="next" size={16} /></Link>;
        }
        const item = line.match(/^([-*]|\d+\.)\s+(.*)$/);
        return item ? (
          <p key={i} className="bot-item"><span className="bot-mark">{/\d/.test(item[1]) ? item[1] : "•"}</span>{inline(item[2])}</p>
        ) : (
          <p key={i}>{inline(line)}</p>
        );
      })}
    </div>
  );
});
