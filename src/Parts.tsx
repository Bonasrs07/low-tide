import { LABEL, type Shown } from '../engine/explain';
import { number, signed } from './format';

/** From the reach of one month to the reach of the next, one part after the other. */
export function Parts({ before, now, parts }: Shown) {
  let at = before;
  const steps = parts.map((part) => {
    const from = at;
    at += part.size;
    return { ...part, from, to: at };
  });
  const top = Math.max(before, now, ...steps.map((s) => s.to));
  const bar = (from: number, to: number) => ({ left: `${(Math.min(from, to) / top) * 100}%`, width: `${(Math.abs(to - from) / top) * 100}%` });

  return (
    <table className="parts">
      <caption>What the change is made of</caption>
      <tbody>
        <tr className="total"><th scope="row">The four weeks before</th><td aria-hidden="true"><i style={bar(0, before)} /></td><td>{number(before)}</td></tr>
        {steps.map(({ cause, size, from, to }) => (
          <tr key={cause} className={size < 0 ? 'down' : size > 0 ? 'up' : 'none'}>
            <th scope="row">{LABEL[cause]}</th>
            <td aria-hidden="true"><i style={bar(from, to)} /></td>
            <td>{signed(size)}</td>
          </tr>
        ))}
        <tr className="total"><th scope="row">The last four weeks</th><td aria-hidden="true"><i style={bar(0, now)} /></td><td>{number(now)}</td></tr>
      </tbody>
    </table>
  );
}
