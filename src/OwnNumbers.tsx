import { type FormEvent, useState } from 'react';
import { CsvError, readCsv } from '../engine/csv';
import type { Account } from './accounts';

const EXAMPLE = 'date,format,reach\n2026-01-05,video,2400\n2026-01-07,photo,810';

export function OwnNumbers({ onRead }: { onRead: (account: Account) => void }) {
  const [text, setText] = useState('');
  const [until, setUntil] = useState('');
  const [problem, setProblem] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    try {
      const posts = readCsv(text);
      const last = posts.at(-1)!.date;
      setProblem('');
      onRead({ id: 'own', name: 'Your account', about: 'Your numbers', from: posts[0]!.date, to: until > last ? until : last, posts });
    } catch (error) {
      if (!(error instanceof CsvError)) throw error;
      setProblem(error.message);
    }
  };

  return (
    <form onSubmit={submit} aria-labelledby="own">
      <h2 id="own">Try it with your own numbers</h2>
      <p>One line for each post: date, format (photo, carousel or video) and reach. Nothing leaves your browser, because there is no server to send it to.</p>
      <label htmlFor="csv">Your posts</label>
      <textarea id="csv" rows={7} value={text} placeholder={EXAMPLE} spellCheck={false} onChange={(e) => setText(e.target.value)} aria-describedby={problem ? 'problem' : undefined} aria-invalid={problem !== ''} />
      <div className="row">
        <span>
          <label htmlFor="until">Last day of the numbers, if it is later than your last post</label>
          <input id="until" type="date" value={until} onChange={(e) => setUntil(e.target.value)} />
        </span>
        <button type="submit">Explain my numbers</button>
      </div>
      <p className="problem" id="problem" role="alert">{problem}</p>
    </form>
  );
}
