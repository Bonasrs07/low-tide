export const FORMATS = ['photo', 'carousel', 'video'] as const;
export type Format = (typeof FORMATS)[number];

export interface Post {
  /** Year, month and day, like 2026-03-09. */
  date: string;
  format: Format;
  reach: number;
}

/** A change in reach is split into these four parts, and they always add up to the whole change. */
export type Cause = 'bigPost' | 'frequency' | 'formats' | 'eachPost';

export interface Period {
  from: string;
  to: string;
  posts: number;
  reach: number;
}

export interface Comparison {
  before: Period;
  now: Period;
  parts: Record<Cause, number>;
  /** How large the part of `eachPost` gets by luck alone, in 19 of 20 shuffles. */
  luck: number;
}

export type Verdict =
  | { kind: 'not-enough'; reason: string }
  | { kind: 'steady' | 'luck' | 'several'; comparison: Comparison }
  | { kind: 'cause'; cause: Cause; comparison: Comparison };
