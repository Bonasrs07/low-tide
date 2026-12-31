import { useMemo, useRef, useState } from 'react';
import { diagnose, WEEKS } from '../engine/diagnose';
import { explain, LIMITS, shown } from '../engine/explain';
import { wholeWeeks } from '../engine/weeks';
import evals from '../evals/results.json';
import { type Account, accounts } from './accounts';
import { date, number } from './format';
import { OwnNumbers } from './OwnNumbers';
import { Parts } from './Parts';
import { Tide } from './Tide';

const PLANTED: Record<string, string> = {
  frequency: 'Posted half as often',
  eachPost: 'Each post reached half',
  formats: 'Stopped making videos',
  bigPost: 'Had one huge post before',
  nothing: 'Nothing changed',
};

export function App() {
  const [account, setAccount] = useState<Account>(accounts[0]!);
  const [own, setOwn] = useState<Account>();
  const answer = useRef<HTMLHeadingElement>(null);

  const { verdict, weeks, unfinished } = useMemo(() => {
    const { posts, from, to } = account;
    const all = wholeWeeks(posts, from, to).slice(-26);
    const last = all.at(-1);
    return { verdict: diagnose(posts, from, to), weeks: all, unfinished: last && last.to < to ? { ...last, from: last.to, to } : undefined };
  }, [account]);
  const { headline, because, next } = explain(verdict, account.posts);
  const comparison = 'comparison' in verdict ? verdict.comparison : undefined;

  const readOwn = (read: Account) => {
    setOwn(read);
    setAccount(read);
    requestAnimationFrame(() => answer.current?.focus());
  };

  return (
    <>
      <header>
        <p className="demo">Demo. The accounts and their numbers are invented.</p>
        <h1>Low Tide</h1>
        <p className="lead">Reach goes up and down, and a dashboard only shows that it did. This says what changed, in one sentence, or admits that it cannot tell.</p>
        <fieldset>
          <legend>Account</legend>
          {[...accounts, ...(own ? [own] : [])].map((a) => (
            <label key={a.id}>
              <input type="radio" name="account" checked={a.id === account.id} onChange={() => setAccount(a)} />
              <span><b>{a.name}</b>{a.about}</span>
            </label>
          ))}
        </fieldset>
      </header>

      <main>
        <h2 className="answer" ref={answer} tabIndex={-1} aria-live="polite">{headline}</h2>
        <Tide weeks={weeks} comparison={comparison} unfinished={unfinished} />
        <div className="under">
          <section className="words" aria-label="The explanation">
            <h3>Because</h3>
            <p>{because}</p>
            <h3>Next step</h3>
            <p>{next}</p>
          </section>
          {comparison && <Parts {...shown(comparison)} />}
        </div>
      </main>

      <div className="ground">
        <section aria-labelledby="limits">
          <h2 id="limits">What it cannot know</h2>
          <ul>{LIMITS.map((limit) => <li key={limit}>{limit}</li>)}</ul>
          <details>
            <summary>The weeks as a table</summary>
            {unfinished && <p>The week that is not over yet is left out. Half a week next to whole ones looks like a drop.</p>}
            <table>
              <thead><tr><th scope="col">Week</th><th scope="col">Posts</th><th scope="col">Reach</th></tr></thead>
              <tbody>{weeks.map((w) => <tr key={w.from}><th scope="row">{date(w.from)} to {date(w.to)}</th><td>{w.posts.length}</td><td>{number(w.reach)}</td></tr>)}</tbody>
            </table>
          </details>
        </section>
        <section aria-labelledby="tested">
          <h2 id="tested">Does it find the right cause?</h2>
          <p>A test makes {number(evals.reduce((n, e) => n + e.accounts, 0))} accounts, changes one thing in each after {WEEKS} weeks, and compares the answer with what was changed.</p>
          <table>
            <thead><tr><th scope="col">What was changed</th><th scope="col">Right</th></tr></thead>
            <tbody>{evals.map((e) => <tr key={e.planted}><th scope="row">{PLANTED[e.planted]}</th><td><b>{e.right}</b> of {e.accounts}</td></tr>)}</tbody>
          </table>
        </section>
        <OwnNumbers onRead={readOwn} />
      </div>
      <footer><p>Built by me with AI coding agents. <a href="https://github.com/Bonasrs07/low-tide">Code and tests on GitHub</a></p></footer>
    </>
  );
}
