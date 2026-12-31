import { expect, it } from 'vitest';
import { readCsv } from '../../engine/csv';

it('reads posts with or without a header, in any order', () => {
  expect(readCsv('Date;Format;Reach\r\n2026-01-07; Photo ;810\n\n2026-01-05;video;2400\n')).toEqual([
    { date: '2026-01-05', format: 'video', reach: 2400 },
    { date: '2026-01-07', format: 'photo', reach: 810 },
  ]);
});

it.each([
  ['', 'There are no posts yet'],
  ['date,format,reach\n2026-02-30,photo,10', 'Line 2: "2026-02-30" is not a date'],
  ['05/01/2026,photo,10', 'Line 1: "05/01/2026" is not a date'],
  ['2026-01-05,story,10', '"story" is not one of photo, carousel, video'],
  ['2026-01-05,photo,-3', '"-3" is not a whole number'],
  ['2026-01-05,photo,2,400', 'without a thousands separator'],
  ['1026-01-05,photo,10\n2026-01-05,photo,10', 'more than two years'],
])('says what is wrong with %j', (text, message) => expect(() => readCsv(text)).toThrow(message));
