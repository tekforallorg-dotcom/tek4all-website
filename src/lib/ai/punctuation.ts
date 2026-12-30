const DASH = /[\u2013\u2014]/;

/** Models still reach for long dashes when told not to, so they are taken out here. */
export function plainDashes(text: string): string {
  return text
    .replace(/(^|\n)[ \t]*[\u2013\u2014]+[ \t]*/g, "$1- ")
    .replace(/(\d)[ \t]*[\u2013\u2014]+[ \t]*(?=\d)/g, "$1 to ")
    .replace(/[ \t]*[\u2013\u2014]+[ \t]*(?=[.,;:!?)\n]|$)/g, "")
    .replace(/[ \t]*[\u2013\u2014]+[ \t]*/g, ", ");
}

/** The same for a stream. Text passes straight through, and only a line holding a dash waits for its next word. */
export async function* plainDashStream(source: AsyncIterable<string>): AsyncGenerator<string> {
  let sent = "";
  let raw = "";
  for await (const text of source) {
    raw += text;
    // Ends at the last character that no later text can change: a letter or mark with no space or dash after it.
    const ready = raw.replace(/[\s\u2013\u2014]+$/, "");
    if (!DASH.test(raw)) {
      if (ready.length > sent.length) {
        yield ready.slice(sent.length);
        sent = ready;
      }
      continue;
    }
    const clean = plainDashes(ready);
    if (clean.length > sent.length) {
      yield clean.slice(sent.length);
      sent = clean;
    }
  }
  const last = plainDashes(raw);
  if (last.length > sent.length) yield last.slice(sent.length);
}
