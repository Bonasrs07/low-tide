import { expect, it } from 'vitest';
import accounts from '../../data/accounts.json';
import { readCsv } from '../../engine/csv';
import { diagnose } from '../../engine/diagnose';
import { explain } from '../../engine/explain';
import type { Post } from '../../engine/types';
import { wholeWeeks } from '../../engine/weeks';
import results from '../../evals/results.json';
import { scoreRules } from '../../evals/score';

/** One photo on each of the given days, counted from Monday 5 January. */
const photos = (days: number[], reach = 100): Post[] => days.map((d) => ({ date: new Date(Date.UTC(2026, 0, 5 + d)).toISOString().slice(0, 10), format: 'photo', reach }));
const everyOtherDay = photos(Array.from({ length: 28 }, (_, i) => i * 2));

it('names the cause that each demo account was made with', () => {
  const said = accounts.map((a) => {
    const verdict = diagnose(readCsv(a.csv.join('\n')), a.from, a.to);
    return [a.id, verdict.kind === 'cause' ? verdict.cause : verdict.kind];
  });
  expect(said).toEqual([['bakery', 'frequency'], ['running', 'formats'], ['books', 'bigPost'], ['trips', 'eachPost'], ['cafe', 'luck'], ['pottery', 'not-enough']]);
});

it('does not count a week that is not over', () => {
  expect(wholeWeeks(everyOtherDay, '2026-01-05', '2026-03-01')).toHaveLength(8);
  expect(wholeWeeks(everyOtherDay, '2026-01-06', '2026-02-28')).toHaveLength(6);
});

it('keeps a week without posts, because silence is also a number', () => {
  const weeks = wholeWeeks(photos([0, 15]), '2026-01-05', '2026-01-25');
  expect(weeks.map((w) => w.posts.length)).toEqual([1, 0, 1]);
});

it('says that it is too early instead of guessing', () => {
  expect(diagnose(everyOtherDay, '2026-01-05', '2026-02-28').kind).toBe('not-enough');
  expect(diagnose(photos([0, 8, 15]), '2026-01-05', '2026-03-01').kind).toBe('not-enough');
  expect(diagnose(photos(everyOtherDay.map((_, i) => i * 2), 0), '2026-01-05', '2026-03-01').kind).toBe('not-enough');
});

it('calls a steady account steady', () => expect(diagnose(everyOtherDay, '2026-01-05', '2026-03-01').kind).toBe('steady'));

it('has a sentence for every answer, in both directions', () => {
  const mirror = (posts: Post[], from: string, to: string) => {
    const weeks = wholeWeeks(posts, from, to).slice(-8);
    const [first, last] = [Date.parse(weeks[0]!.from), Date.parse(weeks.at(-1)!.to)];
    return { from: weeks[0]!.from, to: weeks.at(-1)!.to, posts: weeks.flatMap((w) => w.posts).map((p) => ({ ...p, date: new Date(first + last - Date.parse(p.date)).toISOString().slice(0, 10) })) };
  };
  for (const a of accounts.slice(0, 5)) {
    const posts = readCsv(a.csv.join('\n'));
    const back = mirror(posts, a.from, a.to);
    const [down, up] = [explain(diagnose(posts, a.from, a.to), posts), explain(diagnose(back.posts, back.from, back.to), back.posts)];
    expect(down.headline).toContain('fell');
    expect(up.headline).toContain('grew');
    for (const text of [down, up].flatMap((e) => Object.values(e))) expect(text).not.toMatch(/NaN|undefined|Infinity/);
  }
});

it('finds planted causes as often as the page says', () => expect(scoreRules()).toEqual(results), 30_000);
