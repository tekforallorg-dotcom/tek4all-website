import type { Metadata } from "next";
import Image from "next/image";
import { ArrowRight, Instagram, Linkedin, Mail, Phone } from "lucide-react";
import { LinkGlyph } from "@/components/ui/LinkGlyph";
import { hasEnded, LINKS_HOST, shortUrl, type SiteLink } from "@/lib/links";
import { loadLinks } from "@/lib/linksData";
import { CountTaps } from "./CountTaps";
import "./links.css";

export const revalidate = 60;

const DESCRIPTION = "Programmes, volunteering, partnerships and events from Tek4All, all in one place.";
export const metadata: Metadata = {
  title: "Links",
  description: DESCRIPTION,
  alternates: { canonical: `https://${LINKS_HOST}` },
  openGraph: { title: "Tek4All links", description: DESCRIPTION, url: `https://${LINKS_HOST}`, images: ["/images/share.jpg"] },
};

const SITE = "https://www.tekforall.org";
type Shown = Pick<SiteLink, "title" | "note" | "url" | "icon" | "is_pinned"> & { id?: string };

// Shown only if the list is empty or cannot be read, so the page in our bio is never blank.
const ALWAYS: Shown[] = [
  { title: "Our website", note: "Who we are and what we do", url: SITE, icon: "globe", is_pinned: false },
  { title: "Volunteer with us", note: "", url: `${SITE}/volunteer`, icon: "heart", is_pinned: false },
  { title: "Contact us", note: "", url: `${SITE}/contact`, icon: "mail", is_pinned: false },
];

const SOCIAL = [
  { label: "Instagram", href: "https://www.instagram.com/tekforallorg", Icon: Instagram },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/tekforall", Icon: Linkedin },
  { label: "Email", href: "mailto:impact@tekforall.org", Icon: Mail },
  { label: "Phone", href: "tel:+2347031064144", Icon: Phone },
];

export default async function LinksPage() {
  const live = (await loadLinks())?.filter((l) => l.is_visible && !hasEnded(l));
  const links: Shown[] = live?.length ? live : ALWAYS;

  return (
    <main className="links-page">
      <header className="links-top">
        <Image
          src="https://assets.zyrosite.com/cdn-cgi/image/format=auto,w=1920,fit=crop/dWxBMoMroJirPV5w/shutterstock_1237754227-scaled-copy-d957rrLebWFzK6g2.jpg"
          alt=""
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
        <div className="links-shade" aria-hidden="true" />
        <div className="links-column">
          <a href={SITE} className="links-logo">
            <Image src="/images/tek4all-logo-white.png" alt="Tek4All, go to our website" width={140} height={42} priority />
          </a>
          <h1>
            Skilling Lives,<br /><span className="pixel-card links-mark">Uplifting Minds.</span>
          </h1>
        </div>
      </header>

      <div className="links-band">
        <CountTaps>
          <ul className="links-column links-list">
            {links.map((l, i) => (
              <li key={l.id ?? l.url} style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
                <a href={l.url} data-link={l.id} className={`pixel-card links-card${l.is_pinned ? " links-pinned" : ""}`}>
                  <span className="links-icon"><LinkGlyph name={l.icon} size={l.is_pinned ? 19 : 15} /></span>
                  <span className="links-words">
                    <strong>{l.title}</strong>
                    <span>{l.note || shortUrl(l.url).split("/")[0]}</span>
                  </span>
                  <ArrowRight size={15} strokeWidth={1.8} className="links-arrow" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </CountTaps>
      </div>

      <footer className="links-column links-foot">
        <ul>
          {SOCIAL.map(({ label, href, Icon }) => (
            <li key={label}><a href={href} aria-label={label}><Icon size={18} strokeWidth={1.8} aria-hidden="true" /></a></li>
          ))}
        </ul>
        <p><a href={SITE}>tekforall.org</a> <a href={`${SITE}/privacy`}>Privacy</a></p>
      </footer>
    </main>
  );
}
