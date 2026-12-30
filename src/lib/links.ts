import { z } from "zod";

/** The icons offered in Admin > Links. The names are stored, so do not rename the keys. */
export const LINK_ICONS = {
  link: "Link", globe: "Website", heart: "Volunteer", learn: "Training", handshake: "Partner", calendar: "Event",
  form: "Form", news: "News", video: "Video", photo: "Photos", chat: "Chat", mail: "Email",
} as const;
export type LinkIcon = keyof typeof LINK_ICONS;
export const isLinkIcon = (v: string): v is LinkIcon => Object.hasOwn(LINK_ICONS, v);

export const LINKS_HOST = "links.tekforall.org";

export interface SiteLink {
  id: string;
  title: string;
  note: string;
  url: string;
  icon: string;
  is_pinned: boolean;
  is_visible: boolean;
  /** The last day it shows, as YYYY-MM-DD in Nigeria. */
  hide_after: string | null;
  clicks: number;
}

/** Accepts what people type, such as "tekforall.org/volunteer", an email address or a phone number. */
export function toUrl(typed: string): string | null {
  const v = typed.trim();
  if (/^[^\s@/:]+@[^\s@/:]+\.[a-z]{2,}$/i.test(v)) return `mailto:${v}`;
  if (/^\+\d[\d\s-]{7,18}$/.test(v)) return `tel:${v.replace(/[\s-]/g, "")}`;
  if (/^(mailto:[^\s@]+@[^\s@]+|tel:\+?\d{7,16})$/i.test(v)) return v;
  if (/\s/.test(v)) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(v) && !/^[\w.-]+:\d/.test(v) ? v.replace(/^http:/i, "https:") : `https://${v}`);
    const real = url.protocol === "https:" && !url.username && !url.password && /\.[a-z\d-]{2,}$/i.test(url.hostname);
    return real ? url.href : null;
  } catch {
    return null;
  }
}

export const linkSchema = z.object({
  title: z.string().trim().min(1, "Give the link a name.").max(60, "Keep the name under 60 characters."),
  url: z.string().trim().min(1, "Add the web address.").max(500, "This address is too long.").transform((v, ctx) => {
    const url = toUrl(v);
    if (!url) ctx.addIssue({ code: "custom", message: "Check this address. It should look like tekforall.org/volunteer." });
    return url ?? z.NEVER;
  }),
  note: z.string().trim().max(100, "Keep this under 100 characters."),
  icon: z.string().refine(isLinkIcon, "Choose an icon."),
  is_pinned: z.boolean(),
  hide_after: z.union([z.literal("").transform(() => null), z.iso.date("Choose a date.")]),
});
export type LinkInput = z.input<typeof linkSchema>;
export type LinkErrors = Partial<Record<keyof LinkInput, string>>;

const todayInNigeria = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
export const hasEnded = (link: Pick<SiteLink, "hide_after">) => !!link.hide_after && link.hide_after < todayInNigeria();

/** An address without the parts nobody reads: "ai4goodfestival.org/inscription". */
export function shortUrl(url: string): string {
  if (!url.startsWith("https:")) return url.replace(/^(mailto|tel):/, "");
  const { hostname, pathname } = new URL(url);
  return hostname.replace(/^www\./, "") + (pathname === "/" ? "" : pathname.replace(/\/$/, ""));
}
