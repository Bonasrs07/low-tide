import { type Cause, FORMATS, type Post } from './types';

/** A post this many times above the middle one is told apart, so that it does not blur the rest. */
export const BIG = 5;

const total = (posts: Post[]): number => posts.reduce((sum, p) => sum + p.reach, 0);

function middle(posts: Post[]): number {
  const sorted = posts.map((p) => p.reach).sort((a, b) => a - b);
  const half = sorted.length >> 1;
  return sorted.length % 2 ? sorted[half]! : (sorted[half - 1]! + sorted[half]!) / 2;
}

/** Big posts are exceptions. When most of a month would be one, there is no such thing here. */
function bigPosts(before: Post[], now: Post[]): (post: Post) => boolean {
  const limit = BIG * middle([...before, ...now]);
  const isBig = (post: Post) => limit > 0 && post.reach >= limit;
  return [before, now].some((posts) => posts.filter(isBig).length > posts.length / 2) ? () => false : isBig;
}

/**
 * Splits the change in reach between two periods into four parts.
 *
 * Reach = posts x reach per post. When both change, the usual question is who gets the
 * overlap. Here each side is multiplied by the average of the other one, so there is no
 * overlap left over and the parts add up exactly.
 */
export function split(before: Post[], now: Post[]): Record<Cause, number> {
  const isBig = bigPosts(before, now);
  const big = (posts: Post[]) => total(posts.filter(isBig));
  const [a, b] = [before, now].map((posts) => posts.filter((p) => !isBig(p))) as [Post[], Post[]];

  const perPost = (posts: Post[]) => total(posts) / posts.length;
  const averagePosts = (a.length + b.length) / 2;

  let formats = 0;
  let eachPost = 0;
  for (const format of FORMATS) {
    const [inA, inB] = [a, b].map((posts) => posts.filter((p) => p.format === format)) as [Post[], Post[]];
    if (inA.length + inB.length === 0) continue;
    // A format used in only one period has no "other" value, so all of it counts as a change of format.
    const reachA = perPost(inA.length ? inA : inB);
    const reachB = perPost(inB.length ? inB : inA);
    const [shareA, shareB] = [inA.length / a.length, inB.length / b.length];
    formats += averagePosts * (shareB - shareA) * ((reachA + reachB) / 2);
    eachPost += averagePosts * ((shareA + shareB) / 2) * (reachB - reachA);
  }

  return {
    bigPost: big(now) - big(before),
    frequency: (b.length - a.length) * ((perPost(a) + perPost(b)) / 2),
    formats,
    eachPost,
  };
}

/** A small random generator with a fixed start, so the same posts always get the same answer. */
export function randomFrom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * How big does "each post reached less" get when nothing changed? Shuffle the reach of the
 * posts of one format between the two periods, many times, and look at what comes out.
 */
export function luckOf(before: Post[], now: Post[], shuffles = 400): number {
  const random = randomFrom(1);
  const all = [...before, ...now];
  const sizes: number[] = [];
  for (let n = 0; n < shuffles; n++) {
    const mixed = all.map((p) => ({ ...p }));
    for (const format of FORMATS) {
      const same = mixed.filter((p) => p.format === format);
      for (let i = same.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [same[i]!.reach, same[j]!.reach] = [same[j]!.reach, same[i]!.reach];
      }
    }
    sizes.push(Math.abs(split(mixed.slice(0, before.length), mixed.slice(before.length)).eachPost));
  }
  return sizes.sort((a, b) => a - b)[Math.floor(shuffles * 0.95)]!;
}
