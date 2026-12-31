import { writeFileSync } from 'node:fs';
import { scoreLuck, scoreRules, scoreWeakness } from './score';

const rows = scoreRules();
console.table(rows);
const sum = (key: 'right' | 'wrong cause' | 'accounts') => rows.reduce((n, r) => n + r[key], 0);
console.log(`Right: ${sum('right')} of ${sum('accounts')}. A wrong cause named: ${sum('wrong cause')}.`);
console.table(scoreWeakness());
console.log('Blamed on weaker posts although nothing changed:', scoreLuck());

// The page shows these numbers. A test fails when the rules change and this file does not.
writeFileSync(new URL('./results.json', import.meta.url), `[\n${rows.map((r) => `  ${JSON.stringify(r)}`).join(',\n')}\n]\n`);
