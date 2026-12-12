/** Markup that starts or ends a line, turned into a newline before the tags
 *  go — a block's own text would otherwise run into its neighbour's. */
const LINE_BREAKS = /<br\s*\/?>|<\/?(p|div|li|ul|ol|h[1-6])\b[^>]*>/gi

/**
 * An event's description as plain text for the day sheet, or `null` when it
 * has none worth a line.
 *
 * Google returns whatever the description was written in: plain text from
 * most clients, HTML (`<br>`, `<b>`, `<ul>`) from Google Calendar's own
 * editor. Parsed with `DOMParser`, which builds an inert document — no script
 * runs, no image loads — and only its text is kept, so nothing in a
 * description reaches the page as markup.
 */
export function descriptionText(raw: string | undefined): string | null {
  if (!raw) return null
  const text = /<[a-z/]/i.test(raw) ? htmlText(raw) : raw
  const tidy = text
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  return tidy || null
}

function htmlText(html: string): string {
  const body = new DOMParser().parseFromString(html.replace(LINE_BREAKS, '\n'), 'text/html').body
  // Inert here, but their source is still text to `textContent`.
  for (const code of body.querySelectorAll('script, style')) code.remove()
  // Adjacent blocks (`</p><ul><li>`) stack breaks that the markup never meant
  // as blank lines.
  return (body.textContent ?? '').replace(/\s*\n\s*/g, '\n')
}
