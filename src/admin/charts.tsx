import { useState } from 'react';

export interface Point { label: string; full?: string; value: number }

/** Round a maximum up to a clean axis value that splits evenly in four. */
function niceMax(max: number) {
  if (max <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 6, 8, 10].map((m) => m * pow).find((m) => m >= max)!;
}

function TableView({ data, format, unit }: { data: Point[]; format: (n: number) => string; unit: string }) {
  return (
    <details className="adm-chart__table">
      <summary>View as table</summary>
      <table className="adm-mini">
        <thead><tr><th scope="col">Period</th><th scope="col" className="is-right">{unit}</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.full ?? d.label}><td>{d.full ?? d.label}</td><td className="is-right">{format(d.value)}</td></tr>)}</tbody>
      </table>
    </details>
  );
}

/** Single-series columns, or a line with a light wash. One hue, one axis. */
export function TimeChart({ data, format, unit, kind = 'columns' }: { data: Point[]; format: (n: number) => string; unit: string; kind?: 'columns' | 'line' }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  const ticks = [1, 0.75, 0.5, 0.25, 0];
  const n = data.length;
  const x = (i: number) => ((i + 0.5) / n) * 100;
  const y = (v: number) => 100 - (v / max) * 100;
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i)} ${y(d.value)}`).join(' ');
  const tip = hover === null ? null : data[hover];
  return (
    <div className="adm-chart">
      <div className="adm-chart__body">
        <div className="adm-chart__axis" aria-hidden="true">{ticks.map((t) => <span key={t}>{format(max * t)}</span>)}</div>
        <div className="adm-chart__plot" onPointerLeave={() => setHover(null)}>
          {ticks.map((t) => <i key={t} className="adm-chart__grid" style={{ top: `${(1 - t) * 100}%` }} />)}
          {kind === 'line' && (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path d={`${line} L${x(n - 1)} 100 L${x(0)} 100 Z`} fill="var(--accent)" opacity="0.1" />
              <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            </svg>
          )}
          <div className="adm-chart__cols">
            {data.map((d, i) => (
              <button
                key={d.full ?? d.label}
                type="button"
                className={hover === i ? 'is-hover' : ''}
                aria-label={`${d.full ?? d.label}: ${format(d.value)}`}
                onPointerEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
              >
                {kind === 'columns' ? (
                  <span className="adm-chart__bar" style={{ height: `${(d.value / max) * 100}%` }} />
                ) : (
                  (hover === i || i === n - 1) && <span className="adm-chart__dot" style={{ top: `${y(d.value)}%` }} />
                )}
              </button>
            ))}
          </div>
          {tip && (
            <div className="adm-chart__tip" style={{ left: `${Math.min(88, Math.max(12, x(hover!)))}%`, top: `${y(tip.value)}%` }}>
              <strong>{format(tip.value)}</strong>
              <span>{tip.full ?? tip.label}</span>
            </div>
          )}
        </div>
      </div>
      <div className="adm-chart__labels" aria-hidden="true">{data.map((d) => <span key={d.full ?? d.label}>{d.label}</span>)}</div>
      <TableView data={data} format={format} unit={unit} />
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
