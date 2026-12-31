import { useEffect, useRef, useState } from 'react';
import { shown } from '../engine/explain';
import { type Comparison, FORMATS } from '../engine/types';
import type { Week } from '../engine/weeks';
import { date, number } from './format';

const HEIGHT = 360;
const TOP = 56;
const BOTTOM = 44;

/** A curve that never goes above or below the weeks it connects (monotone cubic). */
function curve(points: [number, number][]): string {
  const slope = points.map((p, i) => {
    const [a, b] = [points[i - 1], points[i + 1]];
    if (!a || !b) return 0;
    const [left, right] = [(p[1] - a[1]) / (p[0] - a[0]), (b[1] - p[1]) / (b[0] - p[0])];
    return left * right <= 0 ? 0 : (2 * left * right) / (left + right);
  });
  return points.slice(1).reduce((path, [x, y], i) => {
    const [fromX, fromY] = points[i]!;
    const third = (x - fromX) / 3;
    return `${path}C${fromX + third} ${fromY + slope[i]! * third} ${x - third} ${y - slope[i + 1]! * third} ${x} ${y}`;
  }, `M${points[0]![0]} ${points[0]![1]}`);
}

/** Reach per week as a water level. The two months that are compared have their average marked. */
export function Tide({ weeks, comparison, unfinished }: { weeks: Week[]; comparison: Comparison | undefined; unfinished: Week | undefined }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1200);
  const [active, setActive] = useState<number | null>(null);
  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  const narrow = width < 640;
  const slots = weeks.length + (unfinished && !narrow ? 1 : 0);
  const step = width / Math.max(slots, 1);
  const x = (i: number) => (i + 0.5) * step;
  const top = Math.max(...weeks.map((w) => w.reach), 1);
  const y = (reach: number) => TOP + (1 - reach / top) * (HEIGHT - TOP - BOTTOM - 24);
  const points = weeks.map((w, i): [number, number] => [x(i), y(w.reach)]);
  const line = points.length > 0 ? `M0 ${points[0]![1]}L${curve(points).slice(1)}` : '';
  const end = points.at(-1);

  // The same rounded month as in the list of parts, so that both agree.
  const level = (from: string, month: number, label: string) => {
    const first = weeks.findIndex((w) => w.from === from);
    const average = month / 4;
    const middle = x(first) + step * 1.5;
    return (
      <g className="level" key={from}>
        <line x1={first * step + 6} x2={(first + 4) * step - 6} y1={y(average)} y2={y(average)} />
        <text x={middle} y={22} textAnchor="middle">{label}</text>
        <text x={middle} y={42} textAnchor="middle" className="amount">{number(average)} a week</text>
      </g>
    );
  };

  const week = active === null ? undefined : weeks[active];
  const every = Math.ceil(56 / step);
  // Above a high week there is no room without covering the averages, so the box goes below it.
  const high = active !== null && points[active]![1] < 164;

  return (
    <div
      className="tide" ref={box}
      onPointerMove={(e) => setActive(Math.min(weeks.length - 1, Math.max(0, Math.floor((e.clientX - box.current!.getBoundingClientRect().left) / step))))}
      onPointerLeave={() => setActive(null)}
    >
      <svg width={width} height={HEIGHT} role="img" aria-label="Reach per week. The same numbers are in the table further down.">
        {end && <path className="water" d={`${line}L${end[0] + step / 2} ${end[1]}V${HEIGHT}H0Z`} />}
        {end && <path className="surface" d={`${line}L${end[0] + step / 2} ${end[1]}`} />}
        {comparison && <line className="border" x1={(weeks.length - 4) * step} x2={(weeks.length - 4) * step} y1={10} y2={HEIGHT} />}
        {comparison && level(comparison.before.from, shown(comparison).before, narrow ? 'Before' : 'The four weeks before')}
        {comparison && level(comparison.now.from, shown(comparison).now, narrow ? 'Now' : 'The last four weeks')}
        {active !== null && <line className="hair" x1={x(active)} x2={x(active)} y1={points[active]![1]} y2={HEIGHT} />}
        {points.map(([px, py], i) => <circle key={weeks[i]!.from} cx={px} cy={py} r={i === active ? 7 : 4.5} />)}
        {weeks.map((w, i) => (weeks.length - 1 - i) % every === 0 && <text className="week" key={w.from} x={Math.min(Math.max(x(i), 24), width - 24)} y={HEIGHT - 16} textAnchor="middle">{date(w.from)}</text>)}
        {slots > weeks.length && (
          <text className="unfinished" x={x(slots - 1)} y={HEIGHT - 36} textAnchor="middle">
            <tspan x={x(slots - 1)}>This week</tspan><tspan x={x(slots - 1)} dy="20">is not over</tspan>
          </text>
        )}
      </svg>
      {week && (
        <div className="tip" style={{ left: Math.min(Math.max(x(active!), 104), width - 104), top: points[active!]![1] + (high ? 16 : -16), transform: `translate(-50%, ${high ? '0' : '-100%'})` }}>
          <b>{number(week.reach)}</b>
          <span>{date(week.from)} to {date(week.to)}</span>
          <span>{week.posts.length === 0 ? 'No posts' : FORMATS.flatMap((f) => { const n = week.posts.filter((p) => p.format === f).length; return n ? [`${n} ${f}${n > 1 ? 's' : ''}`] : []; }).join(', ')}</span>
        </div>
      )}
    </div>
  );
}
