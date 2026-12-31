import { diagnose } from '../engine/diagnose';
import { makeAccount, PLANTED, type Planted } from './accounts';

export type Answer = 'right' | 'no single cause' | 'wrong cause';

/** Plants a known cause in many invented accounts and looks at what the rules say. */
export function scoreRules(accounts = 200) {
  return PLANTED.map((planted: Planted) => {
    const count: Record<Answer, number> = { right: 0, 'no single cause': 0, 'wrong cause': 0 };
    for (let seed = 1; seed <= accounts; seed++) {
      const posts = makeAccount(planted, seed * 101 + PLANTED.indexOf(planted));
      const verdict = diagnose(posts, '2026-01-05', '2026-03-01');
      const named = verdict.kind === 'cause' ? verdict.cause : 'nothing';
      count[named === planted ? 'right' : named === 'nothing' ? 'no single cause' : 'wrong cause']++;
    }
    return { planted, accounts, ...count };
  });
}

/** How weak do posts have to get before the rules dare to say so? */
export function scoreWeakness(accounts = 200) {
  return [0.5, 0.65, 0.75, 0.85].map((left) => {
    let found = 0;
    for (let seed = 1; seed <= accounts; seed++) {
      const verdict = diagnose(makeAccount('eachPost', seed * 101 + 7, left), '2026-01-05', '2026-03-01');
      if (verdict.kind === 'cause' && verdict.cause === 'eachPost') found++;
    }
    return { 'reach lost per post': `${Math.round((1 - left) * 100)}%`, found, accounts };
  });
}

/** How often would "each post reached less" be blamed on an account where nothing changed? */
export function scoreLuck(accounts = 200) {
  let withCheck = 0;
  let withoutCheck = 0;
  for (let seed = 1; seed <= accounts; seed++) {
    const verdict = diagnose(makeAccount('nothing', seed * 101 + 4), '2026-01-05', '2026-03-01');
    if (verdict.kind === 'cause' && verdict.cause === 'eachPost') withCheck++;
    if (verdict.kind === 'luck' || (verdict.kind === 'cause' && verdict.cause === 'eachPost')) withoutCheck++;
  }
  return { withCheck, withoutCheck, accounts };
}
