"use client";

import { useState, type FormEvent } from "react";
import { describe, Field, Group } from "@/components/forms/Field";
import { LinkGlyph } from "@/components/ui/LinkGlyph";
import { LINK_ICONS, type LinkErrors, type LinkInput, type SiteLink } from "@/lib/links";
import { saveLink, type LinkResult } from "./actions";

/** Adds a link, or edits the one it is given. */
export function LinkForm({ link, onDone, onCancel }: { link?: SiteLink; onDone: (r: LinkResult) => void; onCancel: () => void }) {
  const [v, setV] = useState<LinkInput>({
    title: link?.title ?? "",
    url: link?.url.replace(/^(mailto|tel):/, "") ?? "",
    note: link?.note ?? "",
    icon: link?.icon ?? "link",
    is_pinned: link?.is_pinned ?? false,
    hide_after: link?.hide_after ?? "",
  });
  const [errors, setErrors] = useState<LinkErrors>({});
  const [failed, setFailed] = useState("");
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof LinkInput>(key: K, value: LinkInput[K]) => {
    setV((cur) => ({ ...cur, [key]: value }));
    setErrors((cur) => ({ ...cur, [key]: undefined }));
  };
  const fid = (key: string) => `link-${link?.id ?? "new"}-${key}`;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFailed("");
    const r = await saveLink(link?.id ?? null, v).catch((): LinkResult => ({ ok: false, message: "That was not saved. Refresh and try again." }));
    setSaving(false);
    if (r.ok) return onDone(r);
    setErrors(r.errors ?? {});
    setFailed(r.message);
    const first = r.errors && Object.keys(r.errors)[0];
    if (first) document.getElementById(fid(first))?.focus();
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-5 md:grid-cols-2">
      <Field id={fid("title")} label="Name" error={errors.title}>
        <input {...describe(fid("title"), errors.title)} className="field" maxLength={60} value={v.title} onChange={(e) => set("title", e.target.value)} autoFocus />
      </Field>
      <Field id={fid("url")} label="Goes to" help="A web address, an email address, or a phone number starting with +." error={errors.url}>
        <input {...describe(fid("url"), errors.url, "help")} className="field" inputMode="url" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="tekforall.org/volunteer" value={v.url} onChange={(e) => set("url", e.target.value)} />
      </Field>
      <Field id={fid("note")} label="Short line under the name" optional error={errors.note}>
        <input {...describe(fid("note"), errors.note)} className="field" maxLength={100} value={v.note} onChange={(e) => set("note", e.target.value)} />
      </Field>
      <Field id={fid("hide_after")} label="Last day to show it" optional help="Good for events. It leaves the page after this day." error={errors.hide_after}>
        <input {...describe(fid("hide_after"), errors.hide_after, "help")} type="date" className="field" value={v.hide_after} onChange={(e) => set("hide_after", e.target.value)} />
      </Field>
      <Group id={fid("icon")} label="Icon" error={errors.icon} className="md:col-span-2">
        <div className="flex flex-wrap gap-2">
          {Object.entries(LINK_ICONS).map(([name, label], i) => (
            <label key={name} className="chip">
              <input type="radio" id={i === 0 ? fid("icon") : undefined} name={fid("icon")} checked={v.icon === name} onChange={() => set("icon", name)} className="sr-only" />
              <LinkGlyph name={name} size={16} /> {label}
            </label>
          ))}
        </div>
      </Group>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] text-graphite md:col-span-2">
        <input type="checkbox" checked={v.is_pinned} onChange={(e) => set("is_pinned", e.target.checked)} className="h-5 w-5 accent-matte-black" />
        Pin to the top, larger than the rest. One link can be pinned.
      </label>
      <div className="flex flex-wrap items-center gap-3 md:col-span-2">
        <button type="submit" disabled={saving} className="btn btn-sm btn-primary">{saving ? "Saving" : link ? "Save changes" : "Add link"}</button>
        <button type="button" onClick={onCancel} className="btn btn-sm btn-secondary">Cancel</button>
        {failed && <p role="alert" className="text-sm font-medium text-graphite">{failed}</p>}
      </div>
    </form>
  );
}
