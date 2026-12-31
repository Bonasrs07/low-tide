import { luckOf, split } from './split';
import type { Cause, Period, Post, Verdict } from './types';
import { type Week, wholeWeeks } from './weeks';

export const WEEKS = 4;
const MIN_POSTS = 4;
/** Less than this is the normal movement of any account. */
const STEADY = 0.1;
/** One cause is named only when it explains at least this much of the change. */
const MAIN = 0.5;

const period = (weeks: Week[]): Period => ({
  from: weeks[0]!.from,
  to: weeks.at(-1)!.to,
  posts: weeks.reduce((sum, w) => sum + w.posts.length, 0),
  reach: weeks.reduce((sum, w) => sum + w.reach, 0),
});

/** Compares the last four whole weeks with the four before them. The rules run in this order. */
export function diagnose(posts: Post[], from: string, to: string): Verdict {
  const weeks = wholeWeeks(posts, from, to).slice(-2 * WEEKS);
  if (weeks.length < 2 * WEEKS) {
    return { kind: 'not-enough', reason: `There are ${weeks.length} whole weeks and a comparison needs ${2 * WEEKS}.` };
  }
  const [before, now] = [weeks.slice(0, WEEKS), weeks.slice(WEEKS)];
  const [postsBefore, postsNow] = [before, now].map((half) => half.flatMap((w) => w.posts)) as [Post[], Post[]];
  if (Math.min(postsBefore.length, postsNow.length) < MIN_POSTS) {
    return { kind: 'not-enough', reason: `One of the two months has ${Math.min(postsBefore.length, postsNow.length)} posts, and with fewer than ${MIN_POSTS} a single post decides everything.` };
  }

  if (postsBefore.every((p) => p.reach === 0)) return { kind: 'not-enough', reason: 'The earlier month has no reach at all, so there is nothing to compare with.' };

  const comparison = { before: period(before), now: period(now), parts: split(postsBefore, postsNow), luck: luckOf(postsBefore, postsNow) };
  const change = comparison.now.reach - comparison.before.reach;
  if (Math.abs(change) < STEADY * comparison.before.reach) return { kind: 'steady', comparison };

  const ranked = (Object.entries(comparison.parts) as [Cause, number][]).sort(([, a], [, b]) => (b - a) * Math.sign(change));
  const [cause, size] = ranked[0]!;
  if (size / change < MAIN) return { kind: 'several', comparison };
  if (cause === 'eachPost' && Math.abs(size) <= comparison.luck) return { kind: 'luck', comparison };
  return { kind: 'cause', cause, comparison };
}
