import { BIG } from './split';
import { type Cause, type Comparison, FORMATS, type Format, type Post, type Verdict } from './types';

export interface Explanation {
  /** One sentence, to be read out loud in a meeting. */
  headline: string;
  /** The numbers behind it. */
  because: string;
  next: string;
}

/** The change as it is shown: rounded, and still adding up. */
export interface Shown {
  before: number;
  now: number;
  parts: { cause: Cause; size: number }[];
}

export const LABEL: Record<Cause, string> = {
  bigPost: 'One big post',
  frequency: 'How often you posted',
  formats: 'Which formats you used',
  eachPost: 'How far each post went',
};

const number = (n: number): string => Math.round(n).toLocaleString('en-US');
const day = (date: string): string => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const average = (posts: Post[]): number => posts.reduce((sum, p) => sum + p.reach, 0) / posts.length;

/**
 * Rounds to three digits and hands the leftovers to the largest part. A reader who adds up
 * the parts on the screen has to arrive at the total on the screen.
 */
export function shown({ before, now, parts }: Comparison): Shown {
  const unit = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(before.reach, now.reach, 1))) - 2);
  const round = (n: number) => Math.round(n / unit) * unit;
  const total = { before: round(before.reach), now: round(now.reach) };
  const list = (Object.entries(parts) as [Cause, number][]).map(([cause, size]) => ({ cause, size: round(size) }));
  list.sort((a, b) => Math.abs(b.size) - Math.abs(a.size));
  list[0]!.size += total.now - total.before - list.reduce((sum, p) => sum + p.size, 0);
  return { ...total, parts: list };
}

/** The percentage follows from the two rounded numbers, so anyone can check it with a calculator. */
export const percent = ({ before, now }: Shown): number => Math.round(((now - before) / before) * 100);

const inPeriod = (posts: Post[], { from, to }: { from: string; to: string }) => posts.filter((p) => p.date >= from && p.date <= to);

export function explain(verdict: Verdict, posts: Post[]): Explanation {
  if (verdict.kind === 'not-enough') {
    return { headline: 'It is too early to say anything.', because: verdict.reason, next: 'Keep posting and come back when there are eight whole weeks. A guess now would only look like an answer.' };
  }
  const { before, now, luck } = verdict.comparison;
  const rounded = shown(verdict.comparison);
  const change = percent(rounded);
  const fell = change < 0;
  const moved = `Reach ${fell ? 'fell' : 'grew'} ${Math.abs(change)}%`;
  const [old, recent] = [inPeriod(posts, before), inPeriod(posts, now)];

  const withoutCause = (kind: 'steady' | 'luck' | 'several'): Explanation => {
    if (kind === 'steady') {
      return { headline: 'Reach is steady.', because: `It moved ${Math.abs(change)}%, and less than 10% is the normal movement of any account.`, next: 'Change nothing because of these numbers. Look again in four weeks.' };
    }
    if (kind === 'luck') {
      return {
        headline: `${moved}, which is still within the usual ups and downs.`,
        because: `Mixing the same posts at random between the two months moves reach by up to ${number(luck)}. What happened here is not larger than that.`,
        next: 'Change nothing because of these numbers. Look again in four weeks.',
      };
    }
    const [first, second] = rounded.parts;
    return {
      headline: `${moved}, and no single reason explains it.`,
      because: `The two largest parts are "${LABEL[first!.cause].toLowerCase()}" and "${LABEL[second!.cause].toLowerCase()}".`,
      next: 'Change one thing at a time, for four weeks. With two changes at once, the next comparison cannot tell them apart.',
    };
  };
  if (verdict.kind !== 'cause') return withoutCause(verdict.kind);

  switch (verdict.cause) {
    case 'frequency': {
      const perWeek = Math.round(Math.max(before.posts, now.posts) / 4);
      return {
        headline: `${moved}, mostly because you posted ${fell ? 'less' : 'more'} often.`,
        because: `You posted ${now.posts} times in these four weeks and ${before.posts} times in the four before.`,
        next: `${fell ? 'Go back to' : 'Keep'} about ${perWeek} posts a week for four weeks, and look again.`,
      };
    }
    case 'eachPost':
      return {
        headline: `${moved}, mostly because each post reached ${fell ? 'fewer' : 'more'} people.`,
        because: `An average post reached ${number(average(old))} and now reaches ${number(average(recent))}. That is more than luck: mixing the posts at random hardly ever makes such a difference.`,
        next: `Put the three ${fell ? 'weakest' : 'strongest'} posts of these weeks next to the three ${fell ? 'strongest' : 'weakest'} of the weeks before. Look at the first line and the first picture, not only at the subject.`,
      };
    case 'formats': {
      const count = (list: Post[], format: Format) => list.filter((p) => p.format === format).length;
      const shift = (format: Format) => Math.abs(count(recent, format) / recent.length - count(old, format) / old.length);
      const format = [...FORMATS].sort((a, b) => shift(b) - shift(a))[0]!;
      const more = count(recent, format) / recent.length > count(old, format) / old.length;
      const inside = average([...old, ...recent].filter((p) => p.format === format));
      const outside = average([...old, ...recent].filter((p) => p.format !== format));
      return {
        headline: `${moved}, mostly because you posted ${more ? 'more' : 'fewer'} ${format}s.`,
        because: `${count(old, format)} of ${old.length} posts were ${format}s, and now ${count(recent, format)} of ${recent.length}. In this account a ${format} reaches ${number(inside)} people on average, and the other posts ${number(outside)}.`,
        next: `${fell ? 'Go back to the earlier' : 'Keep this'} mix for four weeks, and look again.`,
      };
    }
    case 'bigPost': {
      const big = [...(fell ? old : recent)].sort((a, b) => b.reach - a.reach)[0]!;
      const rest = (list: Post[]) => list.filter((p) => p !== big).reduce((sum, p) => sum + p.reach, 0);
      const without = Math.round(((rest(recent) - rest(old)) / rest(old)) * 100);
      return {
        headline: `${moved}, because one post ${fell ? 'in the month before' : 'this month'} went far beyond the others.`,
        because: `The ${big.format} of ${day(big.date)} reached ${number(big.reach)}, more than ${BIG} times a usual post. Without it, reach ${without === 0 ? 'did not change' : without < 0 ? `fell ${-without}%` : `grew ${without}%`}.`,
        next: 'Do not measure the other months against that one. Try its subject once or twice more, and see if it was the subject or the moment.',
      };
    }
  }
}

/** Said every time, next to the answer and not in small print. */
export const LIMITS = [
  'Someone who saw three posts counts three times.',
  'Ads, holidays and changes made by the platform are not in these numbers.',
  'It shows which number moved. Why people scrolled past is still a question for you.',
];
