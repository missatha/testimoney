'use client';

import { hashString } from '@/lib/rng';
import type { Assignment, Persona } from '@/lib/types';
import { SKIP_COLOR, VERSION_COLOR } from '@/lib/ui';

export type Mood = 'buy' | 'like' | 'skip' | 'idle';

export function moodOf(a?: Assignment): Mood {
  if (!a) return 'idle';
  if (a.choice === 'skip') return 'skip';
  return a.bought ? 'buy' : 'like';
}

/** Avatar bulat ekspresif untuk kerumunan di Arena. */
export function Face({ assignment, size = 22 }: { assignment?: Assignment; size?: number }) {
  const mood = moodOf(assignment);
  const fill = !assignment ? '#EFE8DE' : assignment.choice === 'skip' ? SKIP_COLOR : VERSION_COLOR[assignment.choice];
  const ink = assignment && assignment.choice !== 'skip' && assignment.choice !== 'B' ? '#FFFFFF' : '#1C1917';
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ display: 'block', transition: 'transform .3s' }}>
      <circle cx="20" cy="20" r="18" fill={fill} style={{ transition: 'fill .5s ease' }} />
      {mood === 'idle' && (
        <>
          <circle cx="14" cy="18" r="2" fill="#A8A29E" />
          <circle cx="26" cy="18" r="2" fill="#A8A29E" />
          <path d="M15 27 L25 27" stroke="#A8A29E" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {mood === 'skip' && (
        <>
          <path d="M11 18 L17 18" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M23 18 L29 18" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M15 27 Q20 25 25 27" stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </>
      )}
      {mood === 'like' && (
        <>
          <circle cx="14" cy="17" r="2.4" fill={ink} />
          <circle cx="26" cy="17" r="2.4" fill={ink} />
          <path d="M13 24 Q20 31 27 24" stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </>
      )}
      {mood === 'buy' && (
        <>
          <path d="M10 18 Q14 13 18 18" stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M22 18 Q26 13 30 18" stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M11 23 Q20 35 29 23 Z" fill={ink} />
        </>
      )}
    </svg>
  );
}

const SKIN = ['#F1C27D', '#E0AC80', '#C68B59', '#A8744A', '#8D5A3B', '#6B4226'];
/** Rentang warna kulit per wilayah (indeks awal–akhir di SKIN), supaya beragam tapi masuk akal. */
const SKIN_RANGE: Record<string, [number, number]> = {
  jawa: [0, 4],
  sumatra: [0, 4],
  kalimantan: [0, 3],
  sulawesi: [1, 4],
  bali_nt: [2, 5],
  maluku: [3, 5],
  papua: [4, 5],
};
/** Peluang berhijab per wilayah untuk ilustrasi (perkiraan kasar). */
const HIJAB: Record<string, number> = { jawa: 0.7, sumatra: 0.7, kalimantan: 0.6, sulawesi: 0.55, bali_nt: 0.3, maluku: 0.35, papua: 0.1 };

const OUTFIT: Record<string, string> = {
  mahasiswa: '#1E3A8A',
  'karyawan swasta': '#57534E',
  'pegawai kantoran': '#334155',
  PNS: '#A16207',
  pedagang: '#B45309',
  'wirausaha kecil': '#0F766E',
  ojol: '#15803D',
  'ibu rumah tangga': '#BE185D',
  'buruh pabrik': '#1D4ED8',
  petani: '#65A30D',
  nelayan: '#0E7490',
  guru: '#7C2D12',
  pensiunan: '#78716C',
};

/** Ilustrasi flat satu warga, dibuat dari atributnya. */
export function Portrait({ p, size = 96 }: { p: Persona; size?: number }) {
  const h = hashString(`${p.id}-${p.name}`);
  const [lo, hi] = SKIN_RANGE[p.regionId] ?? [0, 5];
  const skin = SKIN[lo + (h % (hi - lo + 1))];
  const hijab = p.gender === 'P' && (h % 100) / 100 < (HIJAB[p.regionId] ?? 0.5);
  const gray = p.age >= 55;
  const hair = gray ? '#D6D3D1' : '#1C1917';
  const glasses = p.age >= 40 && h % 3 === 0;
  const shirt = OUTFIT[p.occupation] ?? '#57534E';
  const hijabColor = ['#1E3A8A', '#B45309', '#9D174D', '#0F766E', '#57534E'][h % 5];

  return (
    <svg width={size} height={size * 1.1} viewBox="0 0 100 110" role="img" aria-label={`Ilustrasi ${p.name}`}>
      <circle cx="50" cy="55" r="50" fill="#F4EDE3" />
      {/* badan */}
      <rect x="20" y="72" width="60" height="40" rx="22" fill={shirt} />
      {p.occupation === 'pedagang' && <rect x="36" y="80" width="28" height="30" rx="4" fill="#FDF0D9" />}
      {p.occupation === 'guru' && <path d="M50 74 L44 84 L50 100 L56 84 Z" fill="#FDE68A" />}
      {/* rambut belakang / hijab */}
      {hijab ? (
        <path d="M27 50 Q50 8 73 50 L76 80 Q50 92 24 80 Z" fill={hijabColor} />
      ) : p.gender === 'P' ? (
        <path d="M30 46 Q50 14 70 46 L72 66 Q50 60 28 66 Z" fill={hair} />
      ) : null}
      {/* wajah */}
      <ellipse cx="50" cy="50" rx="17" ry="19" fill={skin} />
      {/* rambut depan */}
      {!hijab &&
        (p.gender === 'L' ? (
          gray && h % 2 === 0 ? (
            <path d="M33 42 Q34 34 40 33 L40 37 Q36 38 35 44 Z M67 42 Q66 34 60 33 L60 37 Q64 38 65 44 Z" fill={hair} />
          ) : (
            <path d="M32 44 Q32 26 50 26 Q68 26 68 44 Q64 34 50 33 Q37 34 32 44" fill={hair} />
          )
        ) : (
          <path d="M33 44 Q36 28 50 28 Q64 28 67 44 Q60 35 50 35 Q40 35 33 44" fill={hair} />
        ))}
      {/* topi kerja */}
      {p.occupation === 'ojol' && (
        <>
          <path d="M30 44 Q30 22 50 22 Q70 22 70 44 Z" fill="#15803D" />
          <rect x="30" y="40" width="40" height="5" rx="2" fill="#1C1917" />
        </>
      )}
      {p.occupation === 'petani' && <path d="M20 38 L50 18 L80 38 Z" fill="#D4A15A" />}
      {p.occupation === 'nelayan' && <path d="M32 38 Q50 22 68 38 L76 40 L32 40 Z" fill="#0E7490" />}
      {/* mata, kacamata, mulut */}
      <circle cx="44" cy="50" r="2" fill="#1C1917" />
      <circle cx="56" cy="50" r="2" fill="#1C1917" />
      {glasses && (
        <g fill="none" stroke="#1C1917" strokeWidth="1.5">
          <circle cx="44" cy="50" r="5.5" />
          <circle cx="56" cy="50" r="5.5" />
          <path d="M49.5 50 L50.5 50" />
        </g>
      )}
      <path d="M45 59 Q50 63 55 59" stroke="#1C1917" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      {p.gender === 'L' && p.age >= 35 && h % 4 === 1 && <path d="M44 56 Q50 54 56 56" stroke={hair} strokeWidth="2.4" fill="none" strokeLinecap="round" />}
    </svg>
  );
}
