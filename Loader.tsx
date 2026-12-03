'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '@/lib/i18n';

const LINES_EN = [
  'Counting the stock you almost overproduced…',
  'Turning "this will probably sell" into rupiah…',
  'Separating serious buyers from the "just asking, sis" crowd…',
  'Exchanging guesses for testimonials. Today\'s rate: 1 : 1,000.',
  'Pulling your capital back from the edge…',
  'Activating the "that much? I\'d rather buy meatballs" radar…',
  'Cashing testimonials into profit…',
];
const LINES_ID = [
  'Menghitung stok yang hampir kebanyakan diproduksi…',
  'Mengubah "kayaknya bakal laku" jadi angka rupiah…',
  'Memisahkan pembeli serius dari yang cuma "nanya doang kak"…',
  'Menukar tebakan jadi testimoni. Kurs hari ini: 1 : 1.000.',
  'Menarik modalmu dari tepi jurang boncos…',
  'Mengaktifkan radar "segini? mending buat beli bakso"…',
  'Mencairkan testimoni jadi cuan…',
];

/** Warna warga = palet Testimoney (navy, amber, biru muda, abu batu, arang). */
const PALETTE = ['#1E3A8A', '#F59E0B', '#93A5D9', '#A8A29E', '#1C1917', '#B45309'];
const C = 180; // center of the 360×360 canvas
const R_COIN = 150;
/** People arranged in concentric rings that together form a coin-shaped disc. */
const RINGS: [number, number][] = [
  [0, 1],
  [34, 7],
  [66, 13],
  [98, 19],
  [128, 25],
];
const POS = RINGS.flatMap(([r, n], ri) =>
  Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2 + ri * 0.35;
    return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) };
  }),
);
const N = POS.length;
const pos = (i: number) => POS[i];
const CENTER = { x: C, y: C };
const RING_LEN = 2 * Math.PI * (R_COIN + 12);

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
      <svg viewBox="0 0 360 360" className="loader-svg" aria-hidden="true">
        <circle cx={C} cy={C} r={R_COIN + 12} fill="none" stroke="#E7E0D6" strokeWidth={4} />
        <circle
          cx={C}
          cy={C}
          r={R_COIN + 12}
          fill="none"
          stroke="#F59E0B"
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={RING_LEN}
          strokeDashoffset={RING_LEN * (1 - pct / 100)}
          transform={`rotate(-90 ${C} ${C})`}
          style={{ transition: 'stroke-dashoffset 0.12s linear', opacity: phase === 'count' ? 1 : 0 }}
        />
        {Array.from({ length: N }, (_, i) => {
          const { x, y } = pos(i);
          const isCoin = coinRank[i] < coins;
          const color = PALETTE[(i * 7) % PALETTE.length];
          const merged = phase !== 'count';
          return (
            <g
              key={i}
              style={{
                transformOrigin: `${x}px ${y}px`,
                transform: merged ? `translate(${CENTER.x - x}px, ${CENTER.y - y}px) scale(0.3)` : 'none',
                opacity: merged ? 0 : 1,
                transition: 'transform 0.55s cubic-bezier(.5,0,.2,1), opacity 0.45s ease',
              }}
            >
              <g style={{ opacity: isCoin ? 0 : 1, transition: 'opacity 0.25s ease' }}>
                <circle cx={x} cy={y - 4} r={5.5} fill={color} />
                <rect x={x - 8} y={y + 3} width={16} height={10} rx={5} fill={color} />
              </g>
              <g style={{ opacity: isCoin ? 1 : 0, transition: 'opacity 0.25s ease' }}>
                <circle cx={x} cy={y + 2} r={12} fill="#F59E0B" stroke="#92400E" strokeWidth={1.5} />
                <text x={x} y={y + 6} textAnchor="middle" fontSize={10} fontWeight={800} fill="#78350F">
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
          <circle cx={CENTER.x} cy={CENTER.y} r={R_COIN + 10} fill="#B45309" />
          <circle cx={CENTER.x} cy={CENTER.y} r={R_COIN} fill="#F59E0B" />
          <circle cx={CENTER.x} cy={CENTER.y} r={R_COIN - 18} fill="none" stroke="#92400E" strokeWidth={4} strokeDasharray="2 7" />
          <path d={`M ${C - 95} ${C - 70} A 120 120 0 0 1 ${C + 40} ${C - 118}`} stroke="#FDE68A" strokeWidth={10} strokeLinecap="round" fill="none" opacity={0.7} />
          <text x={CENTER.x} y={CENTER.y + 34} textAnchor="middle" fontSize={96} fontWeight={800} fill="#78350F">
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
