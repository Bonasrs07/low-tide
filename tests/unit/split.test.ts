import { describe, expect, it } from 'vitest';
import { percent, shown } from '../../engine/explain';
import { luckOf, randomFrom, split } from '../../engine/split';
import { FORMATS, type Format, type Post } from '../../engine/types';

const post = (format: Format, reach: number): Post => ({ date: '2026-01-05', format, reach });
const times = (n: number, format: Format, reach: number) => Array.from({ length: n }, () => post(format, reach));
const sum = (posts: Post[]) => posts.reduce((n, p) => n + p.reach, 0);

describe('each part on its own', () => {
  it('half the posts, everything else the same', () =>
    expect(split(times(8, 'photo', 100), times(4, 'photo', 100))).toEqual({ bigPost: 0, frequency: -400, formats: 0, eachPost: 0 }));
  it('the same posts, each reaching half', () =>
    expect(split(times(8, 'photo', 100), times(8, 'photo', 50))).toEqual({ bigPost: 0, frequency: 0, formats: 0, eachPost: -400 }));
  it('photos in place of videos', () =>
    expect(split([...times(4, 'video', 200), ...times(4, 'photo', 100)], times(8, 'photo', 100))).toEqual({ bigPost: 0, frequency: 0, formats: -400, eachPost: 0 }));
  it('one post far above the others', () =>
    expect(split([...times(8, 'photo', 100), post('photo', 5000)], times(8, 'photo', 100))).toEqual({ bigPost: -5000, frequency: 0, formats: 0, eachPost: 0 }));
});

it('adds up to the whole change, for 500 random accounts', () => {
  const random = randomFrom(7);
  const some = () => Array.from({ length: 1 + Math.floor(random() * 25) }, () => post(FORMATS[Math.floor(random() * 3)]!, Math.floor(random() ** 6 * 90_000)));
  for (let i = 0; i < 500; i++) {
    const [before, now] = [some(), some()];
    const parts = Object.values(split(before, now)).reduce((n, part) => n + part, 0);
    expect(parts).toBeCloseTo(sum(now) - sum(before), 4);
  }
});

it('still adds up after rounding, and the percentage fits the rounded numbers', () => {
  const period = { from: '', to: '', posts: 9 };
  const rounded = shown({ before: { ...period, reach: 47_544 }, now: { ...period, reach: 23_456 }, parts: { bigPost: 0, frequency: -27_408.8, formats: 2_165.4, eachPost: 1_155.4 }, luck: 0 });
  expect(rounded).toMatchObject({ before: 47_500, now: 23_500 });
  expect(rounded.parts.reduce((n, p) => n + p.size, 0)).toBe(23_500 - 47_500);
  expect(percent(rounded)).toBe(-51);
});

it('gives the same answer about luck every time', () => {
  const [before, now] = [[90, 210, 80, 400].map((r) => post('photo', r)), [60, 300, 75, 110].map((r) => post('photo', r))];
  expect(luckOf(before, now)).toBe(luckOf(before, now));
});
