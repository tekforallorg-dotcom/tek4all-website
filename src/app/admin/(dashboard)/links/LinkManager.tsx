"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Check, Copy, ExternalLink, Eye, EyeOff, Pencil, Plus, Trash2 } from "lucide-react";
import { LinkGlyph } from "@/components/ui/LinkGlyph";
import { hasEnded, LINKS_HOST, shortUrl, type SiteLink } from "@/lib/links";
import { deleteLink, orderLinks, showLink, type LinkResult } from "./actions";
import { LinkForm } from "./LinkForm";

const when = (day: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(day));

export function LinkManager({ links }: { links: SiteLink[] }) {
  const [open, setOpen] = useState<string | null>(null); // "new", or the id being edited
  const [asking, setAsking] = useState<string | null>(null);
  const [said, setSaid] = useState<LinkResult | null>(null);
  const [version, setVersion] = useState(0);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  const done = (r: LinkResult) => {
    setSaid(r);
    if (r.ok) setVersion((n) => n + 1); // reloads the preview
  };
  const run = (action: () => Promise<LinkResult>) =>
    start(async () => done(await action().catch((): LinkResult => ({ ok: false, message: "That was not saved. Refresh and try again." }))));

  // The pinned link always comes first, so only the others move.
  const rest = links.filter((l) => !l.is_pinned);
  const move = (id: string, by: number) => {
    const ids = rest.map((l) => l.id);
    const from = ids.indexOf(id);
    [ids[from], ids[from + by]] = [ids[from + by], ids[from]];
    run(() => orderLinks(ids));
  };

  return (
    <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div>
        <div className="card mb-5 flex flex-wrap items-center justify-between gap-4 !p-5">
          <div className="min-w-0">
            <p className="text-sm text-dark-steel">Your page</p>
            <p className="break-all font-ui font-medium text-graphite">{LINKS_HOST}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => navigator.clipboard.writeText(`https://${LINKS_HOST}`).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }, () => setSaid({ ok: false, message: "It could not be copied. Select the address and copy it." }))}
            >
              {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />} {copied ? "Copied" : "Copy"}
            </button>
            <a href="/links" target="_blank" rel="noopener" className="btn btn-sm btn-secondary"><ExternalLink size={15} aria-hidden="true" /> Open</a>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => { setOpen("new"); setSaid(null); }}><Plus size={16} aria-hidden="true" /> Add link</button>
          </div>
        </div>

        <p role="status" className={said ? "mb-4 text-sm font-medium text-graphite" : "sr-only"}>{said?.message}</p>

        {open === "new" && (
          <section className="card soft-in mb-5 !p-5" aria-label="Add a link">
            <h2 className="mb-5 text-lg text-graphite">Add a link</h2>
            <LinkForm onDone={(r) => { done(r); setOpen(null); }} onCancel={() => setOpen(null)} />
          </section>
        )}

        {links.length === 0 && open !== "new" && (
          <p className="card text-dark-steel">No links yet. Until you add one, the page shows your website, the volunteer form and your contact page.</p>
        )}

        <ol className="space-y-3">
          {links.map((l) => {
            const place = rest.indexOf(l);
            const off = !l.is_visible ? "Hidden" : hasEnded(l) ? "Ended" : null;
            return (
              <li key={l.id} className="card !p-4 md:!p-5">
                {open === l.id ? (
                  <LinkForm link={l} onDone={(r) => { done(r); setOpen(null); }} onCancel={() => setOpen(null)} />
                ) : (
                  <>
                    <div className="flex items-start gap-4">
                      <span className={`icon-tile h-11! w-11! ${off ? "bg-pale-silver! text-dark-steel!" : ""}`}><LinkGlyph name={l.icon} /></span>
                      <div className="min-w-0 flex-1">
                        <h2 className="text-lg text-graphite [overflow-wrap:anywhere]">{l.title}</h2>
                        {l.note && <p className="text-sm text-dark-steel [overflow-wrap:anywhere]">{l.note}</p>}
                        <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-sm text-dark-steel underline underline-offset-2 [overflow-wrap:anywhere] hover:text-graphite">{shortUrl(l.url)}</a>
                        <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-graphite">
                          <span>{l.clicks.toLocaleString("en-GB")} {l.clicks === 1 ? "tap" : "taps"}</span>
                          {l.is_pinned && <strong className="font-medium">Pinned</strong>}
                          {off && <strong className="font-medium">{off}</strong>}
                          {l.hide_after && <span className="text-dark-steel">Last day {when(l.hide_after)}</span>}
                        </p>
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {asking === l.id ? (
                        <>
                          <p className="flex min-h-11 items-center pr-2 text-sm font-medium text-graphite">Delete this link and its count? This cannot be undone.</p>
                          <button type="button" disabled={pending} onClick={() => { setAsking(null); run(() => deleteLink(l.id)); }} className="btn btn-sm btn-primary">Yes, delete</button>
                          <button type="button" onClick={() => setAsking(null)} className="btn btn-sm btn-secondary">Keep it</button>
                        </>
                      ) : (
                        <>
                          {!l.is_pinned && (
                            <>
                              <button type="button" disabled={pending || place === 0} onClick={() => move(l.id, -1)} aria-label={`Move ${l.title} up`} className="btn btn-sm btn-secondary w-11 px-0"><ArrowUp size={16} aria-hidden="true" /></button>
                              <button type="button" disabled={pending || place === rest.length - 1} onClick={() => move(l.id, 1)} aria-label={`Move ${l.title} down`} className="btn btn-sm btn-secondary w-11 px-0"><ArrowDown size={16} aria-hidden="true" /></button>
                            </>
                          )}
                          <button type="button" onClick={() => { setOpen(l.id); setSaid(null); }} className="btn btn-sm btn-secondary"><Pencil size={15} aria-hidden="true" /> Edit</button>
                          <button type="button" disabled={pending} onClick={() => run(() => showLink(l.id, !l.is_visible))} className="btn btn-sm btn-secondary">
                            {l.is_visible ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />} {l.is_visible ? "Hide" : "Show"}
                          </button>
                          <button type="button" onClick={() => setAsking(l.id)} className="btn btn-sm btn-secondary"><Trash2 size={15} aria-hidden="true" /> Delete</button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <aside className="sticky top-10 hidden xl:block" aria-label="Preview">
        <p className="mb-3 text-sm text-dark-steel">How it looks on a phone</p>
        <div className="h-[660px] w-[322px] overflow-hidden rounded-[36px] border-[6px] border-matte-black bg-matte-black shadow-lift">
          <iframe key={version} src="/links" title="Preview of the links page" className="h-[817px] w-[390px] origin-top-left scale-[0.795] border-0" />
        </div>
      </aside>
    </div>
  );
}
