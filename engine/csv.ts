import { FORMATS, type Format, type Post } from './types';

export class CsvError extends Error {}

/** Reads "date,format,reach" and says which line is wrong. Nothing is guessed. */
export function readCsv(text: string): Post[] {
  const lines = text.split(/\r?\n/).map((line) => line.trim());
  const posts: Post[] = [];
  lines.forEach((line, i) => {
    if (line === '' || (i === 0 && /^date\b/i.test(line))) return;
    const at = `Line ${i + 1}`;
    const cells = line.split(/[,;\t]/).map((cell) => cell.trim());
    if (cells.length !== 3) throw new CsvError(`${at} needs three values: date, format and reach. Write the reach without a thousands separator.`);
    const [date, format, reach] = cells as [string, string, string];
    if (!/^\d{4}-\d\d-\d\d$/.test(date) || new Date(`${date}T00:00:00Z`).toJSON()?.slice(0, 10) !== date) throw new CsvError(`${at}: "${date}" is not a date like 2026-03-09.`);
    if (!FORMATS.includes(format.toLowerCase() as Format)) throw new CsvError(`${at}: "${format}" is not one of ${FORMATS.join(', ')}.`);
    if (!/^\d{1,10}$/.test(reach)) throw new CsvError(`${at}: "${reach}" is not a whole number.`);
    posts.push({ date, format: format.toLowerCase() as Format, reach: Number(reach) });
  });
  if (posts.length === 0) throw new CsvError('There are no posts yet. Add one line for each post.');
  if (posts.length > 2000) throw new CsvError('That is more than 2,000 posts. The last three months are enough.');
  posts.sort((a, b) => a.date.localeCompare(b.date));
  const days = (Date.parse(posts.at(-1)!.date) - Date.parse(posts[0]!.date)) / 86_400_000;
  if (days > 800) throw new CsvError('The posts cover more than two years. Check the dates.');
  return posts;
}
