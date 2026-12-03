'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '@/lib/i18n';

const LINES_EN = [
  'Counting the ad money you almost burned…',
  'Turning "this will probably sell" into rupiah…',
  'Separating serious buyers from the "just asking, sis" crowd…',
  'Exchanging guesses for testimonials. Today\'s rate: 1 : 1,000.',
  'Pulling your ad budget back from the edge…',
  'Activating the "that much? I\'d rather buy meatballs" radar…',
  'Cashing testimonials into profit…',
];
const LINES_ID = [
  'Menghitung uang iklan yang hampir kamu bakar…',
  'Mengubah "kayaknya bakal laku" jadi angka rupiah…',
  'Memisahkan pembeli serius dari yang cuma "nanya doang kak"…',
  'Menukar tebakan jadi testimoni. Kurs hari ini: 1 : 1.000.',
  'Menarik budget iklanmu dari tepi jurang boncos…',
  'Mengaktifkan radar "segini? mending buat beli bakso"…',
  'Mencairkan testimoni jadi cuan…',
];

/** Warna warga = palet Testimoney (navy, amber, biru muda, abu batu, arang). */
const PALETTE = ['#1E3A8A', '#F59E0B', '#93A5D9', '#A8A29E', '#1C1917', '#B45309'];
const COLS = 16;
const ROWS = 5;
const N = COLS * ROWS;
const CENTER = { x: 340, y: 115 };

function pos(i: number) {
  const c = i % COLS;
  const r = Math.floor(i / COLS);
  return { x: 60 + c * 37, y: 28 + r * 42 };
}

export default function Loader({ onDone }: { onDone: () => void }) {
  const { t, lang } = useT();
  const LINES = lang === 'id' ? LINES_ID : LINES_EN;
  const FINAL = t('Less guessing, more cashing.', 'Testimoni dulu, cuan kemudian.');
  const [pct, setPct] = useState(0);
  const [phase, setPhase] = useState<'count' | 'merge' | 'coin' | 'out'>('count');
  const order = useMemo(() => {
    const idx = Array.from({ length: N }, (_, i) => i);
    for (let i = N - 1; i > 0; i--) {
      const j = (i * 7919 + 13) % (i + 1);
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    return idx;
  }, []);
  const coinRank = useMemo(() => {
    const r = new Array<number>(N);
    order.forEach((v, k) => (r[v] = k));
    return r;
  }, [order]);

  useEffect(() => {
    if (phase !== 'count') return;
    const t = setInterval(() => setPct((p) => Math.min(100, p + 2)), 55);
    return () => clearInterval(t);
  }, [phase]);

  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  const full = pct >= 100;
  useEffect(() => {
    if (!full) return;
    const timers = [
      setTimeout(() => setPhase('merge'), 250),
      setTimeout(() => setPhase('coin'), 750),
      setTimeout(() => setPhase('out'), 2200),
      setTimeout(() => doneRef.current(), 2650),
    ];
    return () => timers.forEach(clearTimeout);
  }, [full]);

  const coins = Math.floor((pct / 100) * N);
  const line = phase === 'count' ? LINES[Math.min(LINES.length - 1, Math.floor((pct / 100) * LINES.length))] : FINAL;

  return (
    <div className={`loader ${phase === 'out' ? 'out' : ''}`} role="status" aria-live="polite">
      <svg viewBox="0 0 680 230" className="loader-svg" aria-hidden="true">
        {Array.from({ length: N }, (_, i) => {
          const { x, y } = pos(i);
          const isCoin = coinRank[i] < coins;
          const color = PALETTE[(i * 7) % PALETTE.length];
          const merged = phase !== 'count';
          return (
            <g
              key={i}
              style={{
                transformOrigin: `${x}px ${y + 8}px`,
                transform: merged ? `translate(${CENTER.x - x}px, ${CENTER.y - (y + 8)}px) scale(0.3)` : 'none',
                opacity: merged ? 0 : 1,
                transition: 'transform 0.55s cubic-bezier(.5,0,.2,1), opacity 0.45s ease',
              }}
            >
              <g style={{ opacity: isCoin ? 0 : 1, transition: 'opacity 0.25s ease' }}>
                <circle cx={x} cy={y} r={7} fill={color} />
                <rect x={x - 10} y={y + 9} width={20} height={13} rx={7} fill={color} />
              </g>
              <g style={{ opacity: isCoin ? 1 : 0, transition: 'opacity 0.25s ease' }}>
                <circle cx={x} cy={y + 8} r={12} fill="#F59E0B" stroke="#92400E" strokeWidth={1.5} />
                <text x={x} y={y + 12} textAnchor="middle" fontSize={10} fontWeight={800} fill="#78350F">
                  Rp
                </text>
              </g>
            </g>
          );
        })}
        <g
          style={{
            transformOrigin: `${CENTER.x}px ${CENTER.y}px`,
            transform: phase === 'coin' || phase === 'out' ? 'scale(1)' : 'scale(0.4)',
            opacity: phase === 'coin' || phase === 'out' ? 1 : 0,
            transition: 'transform 0.5s cubic-bezier(.3,1.6,.5,1), opacity 0.35s ease',
          }}
        >
          <circle cx={CENTER.x} cy={CENTER.y} r={78} fill="#F59E0B" />
          <circle cx={CENTER.x} cy={CENTER.y} r={64} fill="none" stroke="#92400E" strokeWidth={3} />
          <text x={CENTER.x} y={CENTER.y + 17} textAnchor="middle" fontSize={48} fontWeight={800} fill="#78350F">
            Rp
          </text>
        </g>
      </svg>
      <div className="loader-pct">{phase === 'count' ? `${pct}%` : t('Ready!', 'Siap!')}</div>
      <p className="loader-line">{line}</p>
      <button className="loader-skip" onClick={onDone}>
        {t('Skip', 'Lewati')}
      </button>
    </div>
  );
}
