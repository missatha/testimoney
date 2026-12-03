'use client';

/** Grafik garis sederhana (SVG), responsif, tanpa library. */
export interface Series {
  name: string;
  color: string;
  values: number[];
  dashed?: boolean;
  axis?: 'left' | 'right';
}

interface Props {
  xLabels: string[];
  series: Series[];
  height?: number;
  marker?: { index: number; label: string };
  formatLeft?: (v: number) => string;
  formatRight?: (v: number) => string;
  ariaLabel: string;
}

export default function LineChart({ xLabels, series, height = 240, marker, formatLeft = String, formatRight = String, ariaLabel }: Props) {
  const W = 640;
  const H = height;
  const pad = { l: 56, r: 56, t: 16, b: 32 };
  const n = xLabels.length;
  const x = (i: number) => pad.l + (i * (W - pad.l - pad.r)) / Math.max(1, n - 1);
  const range = (axis: 'left' | 'right') => {
    const vals = series.filter((s) => (s.axis ?? 'left') === axis).flatMap((s) => s.values);
    if (!vals.length) return [0, 1];
    const lo = Math.min(0, ...vals);
    const hi = Math.max(...vals);
    return [lo, hi === lo ? lo + 1 : hi];
  };
  const L = range('left');
  const R = range('right');
  const y = (v: number, axis: 'left' | 'right') => {
    const [lo, hi] = axis === 'left' ? L : R;
    return pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b);
  };
  const ticks = [0, 0.5, 1];
  const every = Math.max(1, Math.ceil(n / 8));
  const hasRight = series.some((s) => s.axis === 'right');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ariaLabel} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {ticks.map((t) => {
        const yy = pad.t + (1 - t) * (H - pad.t - pad.b);
        return (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={yy} y2={yy} stroke="#EFE8DE" />
            <text x={pad.l - 8} y={yy + 4} textAnchor="end" fontSize="11" fill="#57534E">
              {formatLeft(L[0] + t * (L[1] - L[0]))}
            </text>
            {hasRight && (
              <text x={W - pad.r + 8} y={yy + 4} fontSize="11" fill="#57534E">
                {formatRight(R[0] + t * (R[1] - R[0]))}
              </text>
            )}
          </g>
        );
      })}
      {L[0] < 0 && <line x1={pad.l} x2={W - pad.r} y1={y(0, 'left')} y2={y(0, 'left')} stroke="#A8A29E" strokeDasharray="3 3" />}
      {xLabels.map((l, i) =>
        i % every === 0 || (i === n - 1 && (n - 1) % every >= every / 2) ? (
          <text key={i} x={x(i)} y={H - 10} textAnchor="middle" fontSize="11" fill="#57534E">
            {l}
          </text>
        ) : null,
      )}
      {marker && (
        <g>
          <line x1={x(marker.index)} x2={x(marker.index)} y1={pad.t} y2={H - pad.b} stroke="#1C1917" strokeDasharray="4 3" />
          <text x={x(marker.index)} y={pad.t + 10} textAnchor={marker.index > n * 0.7 ? 'end' : 'start'} dx={marker.index > n * 0.7 ? -6 : 6} fontSize="12" fontWeight="700" fill="#1C1917">
            {marker.label}
          </text>
        </g>
      )}
      {series.map((s) => (
        <polyline
          key={s.name}
          fill="none"
          stroke={s.color}
          strokeWidth={2.5}
          strokeDasharray={s.dashed ? '6 4' : undefined}
          strokeLinejoin="round"
          points={s.values.map((v, i) => `${x(i)},${y(v, s.axis ?? 'left')}`).join(' ')}
        />
      ))}
    </svg>
  );
}

export function Legend({ series }: { series: Series[] }) {
  return (
    <div className="legend">
      {series.map((s) => (
        <span key={s.name} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <svg width="24" height="8" aria-hidden="true">
            <line x1="0" x2="24" y1="4" y2="4" stroke={s.color} strokeWidth="3" strokeDasharray={s.dashed ? '5 3' : undefined} />
          </svg>
          {s.name}
        </span>
      ))}
    </div>
  );
}
