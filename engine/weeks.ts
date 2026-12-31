import type { Post } from './types';

const DAY = 86_400_000;
const day = (date: string): number => Date.parse(`${date}T00:00:00Z`) / DAY;
const text = (n: number): string => new Date(n * DAY).toISOString().slice(0, 10);

/** Monday of the week, as a day number. Day 0 was a Thursday. */
const monday = (n: number): number => n - ((n + 3) % 7);

export interface Week {
  from: string;
  to: string;
  posts: Post[];
  reach: number;
}

/**
 * Cuts the posts into weeks from Monday to Sunday, also the empty ones in between.
 * The first and the last week only count when the data covers them from end to end:
 * half a week next to whole ones looks like a drop that never happened.
 */
export function wholeWeeks(posts: Post[], from: string, to: string): Week[] {
  const first = monday(day(from) + 6);
  const weeks: Week[] = [];
  for (let start = first; start + 6 <= day(to); start += 7) {
    const inside = posts.filter((p) => day(p.date) >= start && day(p.date) <= start + 6);
    weeks.push({ from: text(start), to: text(start + 6), posts: inside, reach: inside.reduce((sum, p) => sum + p.reach, 0) });
  }
  return weeks;
}
