const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "2026-12-14" → "14 December 2026"; a year or a year and month alone also work. */
export function showDate(iso) {
  const [y, m, d] = String(iso).split('-').map(Number);
  return [d, m && MONTHS[m - 1], y].filter(Boolean).join(' ');
}

/** What to print beside a source. An undated page says so, and shows when it was read. */
export const sourceDate = (s) => (s.published ? showDate(s.published) : `undated page, read ${showDate(s.read_on)}`);

/** When something happened: the label if it is a date, or else the first month and year in the text. */
export const whenOf = (f) => (sortKey(f.field) ? f.field : f.value.match(new RegExp(`\\b(${MONTHS.join('|')}) (19|20)\\d{2}\\b`))?.[0] ?? f.field);

/** Sortable number from text like "Dec 2026", "April 2026", "closed 6 Nov 2026" or "2025". */
export function sortKey(text) {
  const year = text.match(/\b(19|20)\d{2}\b/);
  if (!year) return 0;
  const month = MONTHS.findIndex((m) => new RegExp(`\\b${m.slice(0, 3)}`, 'i').test(text)) + 1;
  const day = Number(text.match(/\b(\d{1,2}) [A-Z][a-z]{2}/)?.[1] ?? 0);
  return Number(year[0]) * 10000 + month * 100 + day;
}
