import { useId, useState } from 'react';

export interface Point { label: string; full?: string; value: number }

/** Round a maximum up to a clean axis value that splits evenly in four. */
function niceMax(max: number) {
  if (max <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 6, 8, 10].map((m) => m * pow).find((m) => m >= max)!;
}

export interface Series { name: string; data: Point[]; color: string }

function TableView({ series, format }: { series: Series[]; format: (n: number) => string }) {
  return (
    <details className="adm-chart__table">
      <summary>View as table</summary>
      <table className="adm-mini">
        <thead><tr><th scope="col">Period</th>{series.map((s) => <th key={s.name} scope="col" className="is-right">{s.name}</th>)}</tr></thead>
        <tbody>
          {series[0].data.map((d, i) => (
            <tr key={d.full ?? d.label}><td>{d.full ?? d.label}</td>{series.map((s) => <td key={s.name} className="is-right">{format(s.data[i].value)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

export const Legend = ({ items }: { items: { name: string; color: string }[] }) => (
  <ul className="adm-legend">{items.map((s) => <li key={s.name}><i style={{ background: s.color }} />{s.name}</li>)}</ul>
);

/**
 * Columns, or lines over a dotted ground. The first series carries the fill, any others are dashed.
 * `mini` is the stat-card size: no axis or table, just first, middle and last labels.
 */
export function TimeChart({ series, format, kind = 'columns', mini }: { series: Series[]; format: (n: number) => string; kind?: 'columns' | 'line'; mini?: boolean }) {
  const fill = useId();
  const [hover, setHover] = useState<number | null>(null);
  const { data, color } = series[0];
  const max = niceMax(Math.max(...series.flatMap((s) => s.data.map((d) => d.value)), 0));
  const ticks = [1, 0.75, 0.5, 0.25, 0];
  const n = data.length;
  const x = (i: number) => ((i + 0.5) / n) * 100;
  const y = (v: number) => 100 - (v / max) * 100;
  // Flat tangents at every point: smooth, and never above or below the real values.
  const path = (pts: Point[]) => pts.map((d, i) => {
    if (!i) return `M${x(0)} ${y(d.value)}`;
    const mid = (x(i - 1) + x(i)) / 2;
    return `C${mid} ${y(pts[i - 1].value)} ${mid} ${y(d.value)} ${x(i)} ${y(d.value)}`;
  }).join(' ');
  const line = path(data);
  const shown = data.map((_, i) => !mini || i === 0 || i === n - 1 || i === Math.floor((n - 1) / 2));
  return (
    <div className={`adm-chart ${mini ? 'is-mini' : ''}`}>
      <div className="adm-chart__body">
        {!mini && <div className="adm-chart__axis" aria-hidden="true">{ticks.map((t) => <span key={t}>{format(max * t)}</span>)}</div>}
        <div className="adm-chart__plot" onPointerLeave={() => setHover(null)}>
          {kind === 'line' && (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <defs><linearGradient id={fill} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity="0.34" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
              <path d={`${line} L${x(n - 1)} 100 L${x(0)} 100 Z`} fill={`url(#${fill})`} />
              {[...series].reverse().map((s) => (
                <path key={s.name} d={path(s.data)} fill="none" stroke={s.color} strokeWidth="2" strokeDasharray={s === series[0] ? undefined : '7 6'} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              ))}
            </svg>
          )}
          <div className="adm-chart__cols">
            {data.map((d, i) => (
              <button
                key={d.full ?? d.label}
                type="button"
                tabIndex={mini ? -1 : undefined}
                className={`${hover === i ? 'is-hover' : ''} ${i === n - 1 ? 'is-last' : ''}`}
                aria-label={`${d.full ?? d.label}: ${series.map((s) => `${s.name} ${format(s.data[i].value)}`).join(', ')}`}
                onPointerEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              >
                {kind === 'columns' ? (
                  <span className="adm-chart__bar" style={{ height: `${(d.value / max) * 100}%`, background: color }} />
                ) : (
                  (hover === i || (i === n - 1 && !mini)) && series.map((s) => <span key={s.name} className="adm-chart__dot" style={{ top: `${y(s.data[i].value)}%`, background: s.color }} />)
                )}
              </button>
            ))}
          </div>
          {hover !== null && data[hover] && (
            <div className="adm-chart__tip" style={{ left: `${x(hover)}%`, top: `${Math.min(...series.map((s) => y(s.data[hover].value)))}%`, transform: `translate(-${x(hover)}%, calc(-100% - 10px))` }}>
              <span>{data[hover].full ?? data[hover].label}</span>
              {series.map((s) => <span key={s.name} className="adm-chart__row"><i style={{ background: s.color }} />{s.name}<strong>{format(s.data[hover].value)}</strong></span>)}
            </div>
          )}
        </div>
      </div>
      <div className="adm-chart__labels" aria-hidden="true">{data.map((d, i) => <span key={d.full ?? d.label}>{shown[i] && d.label}</span>)}</div>
      {!mini && series.length > 1 && <Legend items={series} />}
      {!mini && <TableView series={series} format={format} />}
    </div>
  );
}

export interface Slice { label: string; value: number; color: string }

/** One whole in hatched blocks, with every amount printed in the list below it. */
export function SplitBar({ data, format }: { data: Slice[]; format: (n: number) => string }) {
  const some = data.filter((d) => d.value > 0);
  return (
    <div className="adm-splitbar">
      <div className="adm-splitbar__bar" aria-hidden="true">{some.map((d) => <i key={d.label} style={{ flexGrow: d.value, backgroundColor: d.color }} />)}</div>
      <ul className="adm-keys">{data.map((d) => <li key={d.label}><i style={{ background: d.color }} /><span>{d.label}</span><b>{format(d.value)}</b></li>)}</ul>
    </div>
  );
}

/** Ring and list read together: pointing at either one shows that slice in the middle. */
export function Donut({ data, unit }: { data: Slice[]; unit: (n: number) => string }) {
  const [on, setOn] = useState<string | null>(null);
  const some = data.filter((d) => d.value > 0);
  const total = some.reduce((n, d) => n + d.value, 0);
  const active = some.find((d) => d.label === on);
  const gap = some.length > 1 ? 1.6 : 0;
  let from = 0;
  return (
    <div className="adm-donut" onPointerLeave={() => setOn(null)}>
      <div className="adm-donut__ring">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {some.map((d) => {
            const share = (d.value / total) * 100;
            const start = from;
            from += share;
            return (
              <circle
                key={d.label} cx="50" cy="50" r="42" pathLength={100} fill="none" stroke={d.color} strokeWidth="10"
                strokeDasharray={`${share - gap} ${100 - share + gap}`} strokeDashoffset={-(start + gap / 2)} transform="rotate(-90 50 50)"
                opacity={active && active !== d ? 0.35 : 1} onPointerEnter={() => setOn(d.label)}
              />
            );
          })}
        </svg>
        <p aria-hidden="true"><b>{active ? active.value : total}</b><span>{active ? active.label : unit(total)}</span></p>
      </div>
      <ul className="adm-keys">
        {some.map((d) => (
          <li key={d.label} className={active === d ? 'is-on' : ''} onPointerEnter={() => setOn(d.label)}>
            <i style={{ background: d.color }} /><span>{d.label}</span><b>{d.value}</b><small>{Math.round((d.value / total) * 100)}%</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Ranked horizontal bars. Every value is printed, so no separate table is needed. */
export function BarList({ data, format = String }: { data: (Point & { href?: string })[]; format?: (n: number) => string }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="adm-bars">
      {data.map((d) => (
        <li key={d.label}>
          <span className="adm-bars__label">{d.href ? <a href={d.href}>{d.label}</a> : d.label}</span>
          <span className="adm-bars__value">{format(d.value)}</span>
          <span className="adm-bars__track"><span style={{ width: `${(d.value / max) * 100}%` }} /></span>
        </li>
      ))}
    </ul>
  );
}
