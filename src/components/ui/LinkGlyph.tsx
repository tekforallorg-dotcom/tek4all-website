import { CalendarDays, FileText, Globe, GraduationCap, Handshake, HeartHandshake, ImageIcon, Link2, Mail, MessageCircle, Newspaper, Play, type LucideIcon } from "lucide-react";
import { isLinkIcon, type LinkIcon } from "@/lib/links";

const GLYPHS: Record<LinkIcon, LucideIcon> = {
  link: Link2, globe: Globe, heart: HeartHandshake, learn: GraduationCap, handshake: Handshake, calendar: CalendarDays,
  form: FileText, news: Newspaper, video: Play, photo: ImageIcon, chat: MessageCircle, mail: Mail,
};

export function LinkGlyph({ name, size = 18 }: { name: string; size?: number }) {
  const Glyph = GLYPHS[isLinkIcon(name) ? name : "link"];
  return <Glyph size={size} strokeWidth={1.8} aria-hidden="true" />;
}
