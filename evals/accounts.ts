import { randomFrom } from '../engine/split';
import type { Format, Post } from '../engine/types';

export type Planted = 'frequency' | 'eachPost' | 'formats' | 'bigPost' | 'nothing';
export const PLANTED: Planted[] = ['frequency', 'eachPost', 'formats', 'bigPost', 'nothing'];

const START = Date.UTC(2026, 0, 5); // a Monday

const USUAL: Format[] = ['video', 'carousel', 'video', 'photo', 'video', 'carousel', 'video', 'photo', 'carousel', 'video'];
const AFTER: Format[] = ['photo', 'photo', 'carousel', 'photo', 'photo', 'photo', 'carousel', 'photo', 'photo', 'photo'];

/** Makes eight weeks of an account in which exactly one thing went wrong after week four. `left` is what remains of the reach when posts get weaker. */
export function makeAccount(planted: Planted, seed: number, left = 0.5): Post[] {
  const random = randomFrom(seed);
  const bell = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const base = 500 + random() * 4000;
  const noise = 0.25 + random() * 0.25; // how much posts differ among themselves
  const strength: Record<Format, number> = { photo: 0.6, carousel: 1, video: 1.9 };
  const perWeek = 3 + Math.floor(random() * 3);

  const posts: Post[] = [];
  for (let week = 0; week < 8; week++) {
    const after = week >= 4;
    const count = after && planted === 'frequency' ? Math.max(1, Math.round(perWeek * 0.5)) : perWeek;
    for (let i = 0; i < count; i++) {
      // The formats take turns, so their mix only changes when that is the planted cause.
      const format = (after && planted === 'formats' ? AFTER : USUAL)[posts.length % 10]!;
      const weaker = after && planted === 'eachPost' ? left : 1;
      const date = new Date(START + (week * 7 + Math.floor((i * 7) / count)) * 86_400_000).toISOString().slice(0, 10);
      posts.push({ date, format, reach: Math.round(base * strength[format] * weaker * Math.exp(noise * bell())) });
    }
  }
  if (planted === 'bigPost') posts[Math.floor(random() * perWeek * 4)]!.reach = Math.round(base * (14 + random() * 10));
  return posts;
}
