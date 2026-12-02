'use client';

/**
 * Peta Indonesia per wilayah (bentuk disederhanakan).
 * Untuk peta per provinsi yang akurat, ganti PATHS dengan GeoJSON provinsi yang sudah disederhanakan.
 */
const PATHS: Record<string, { d: string; label: [number, number] }> = {
  sumatra: { d: 'M40,70 L90,50 L170,150 L250,260 L240,300 L200,290 L120,190 L50,110 Z', label: [60, 38] },
  jawa: { d: 'M255,312 L420,318 L462,338 L400,346 L262,334 Z', label: [250, 386] },
  kalimantan: { d: 'M300,120 L380,90 L450,110 L470,180 L430,250 L350,260 L310,210 Z', label: [318, 76] },
  sulawesi: { d: 'M520,130 L560,110 L600,120 L562,142 L548,170 L592,180 L562,200 L552,250 L532,262 L520,200 Z', label: [556, 96] },
  bali_nt: { d: 'M470,345 L492,342 L502,352 L476,356 Z M512,350 L600,345 L640,360 L520,366 Z', label: [520, 394] },
  maluku: { d: 'M660,170 L690,160 L700,200 L670,210 Z M640,240 L690,235 L700,250 L650,255 Z', label: [612, 286] },
  papua: { d: 'M740,180 L830,170 L960,230 L960,330 L880,320 L800,260 L750,240 L720,210 Z', label: [790, 160] },
};

interface Props {
  fills: Record<string, string>;
  labels?: Record<string, string>;
  onToggle?: (regionId: string) => void;
  names?: Record<string, string>;
  ariaLabel: string;
}

export default function IndonesiaMap({ fills, labels, onToggle, names, ariaLabel }: Props) {
  return (
    <svg role="img" aria-label={ariaLabel} viewBox="0 0 1000 400" style={{ width: '100%', height: 'auto' }}>
      {Object.entries(PATHS).map(([id, p]) => (
        <path
          key={id}
          d={p.d}
          fill={fills[id] ?? '#F1ECE4'}
          stroke="#FFFFFF"
          strokeWidth={3}
          style={{ cursor: onToggle ? 'pointer' : 'default', transition: 'fill 0.4s ease' }}
          onClick={onToggle ? () => onToggle(id) : undefined}
        >
          {names?.[id] && <title>{names[id]}</title>}
        </path>
      ))}
      {labels &&
        Object.entries(PATHS).map(([id, p]) =>
          labels[id] ? (
            <text key={id} x={p.label[0]} y={p.label[1]} fontSize={17} fontWeight={800} fill="#1C1917">
              {labels[id]}
            </text>
          ) : null,
        )}
    </svg>
  );
}
