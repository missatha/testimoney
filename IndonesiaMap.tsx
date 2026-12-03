'use client';

import { useState } from 'react';
import mapData from '@/data/indonesia-map.json';

/**
 * Peta Indonesia 38 provinsi (pembaruan 2023, termasuk pemekaran Papua), garis pantai detail dan pulau kecil ikut tampil.
 * Warna diatur per wilayah (`fills`), dengan opsi warna per provinsi (`provinceFills`).
 */
interface ProvinceShape {
  name: string;
  region: string;
  d: string;
  cx: number;
  cy: number;
}

const PROVINCES = mapData.provinces as ProvinceShape[];

/** Posisi label tiap wilayah di viewBox 1000 × 371. */
const LABEL_AT: Record<string, [number, number]> = {
  sumatra: [40, 262],
  jawa: [200, 358],
  bali_nt: [520, 362],
  kalimantan: [300, 24],
  sulawesi: [600, 112],
  maluku: [650, 22],
  papua: [820, 118],
};

interface Props {
  fills: Record<string, string>;
  provinceFills?: Record<string, string>;
  labels?: Record<string, string>;
  onToggle?: (regionId: string) => void;
  onHover?: (info: { region: string; province: string } | null) => void;
  ariaLabel: string;
  emptyFill?: string;
}

export default function IndonesiaMap({ fills, provinceFills, labels, onToggle, onHover, ariaLabel, emptyFill = '#E7E0D6' }: Props) {
  const [hover, setHover] = useState<string | null>(null);
  return (
    <svg role="img" aria-label={ariaLabel} viewBox={mapData.viewBox} style={{ width: '100%', height: 'auto', display: 'block' }}>
      {PROVINCES.map((p) => (
        <path
          key={p.name}
          d={p.d}
          fill={provinceFills?.[p.name] ?? fills[p.region] ?? emptyFill}
          // Garis tepi = warna isi, supaya batas antarprovinsi tidak terlihat (tampil seperti peta utuh).
          stroke={provinceFills?.[p.name] ?? fills[p.region] ?? emptyFill}
          strokeWidth={0.6}
          strokeLinejoin="round"
          opacity={hover && hover !== p.region ? 0.55 : 1}
          style={{ cursor: onToggle ? 'pointer' : 'default', transition: 'fill 0.4s ease, opacity 0.2s ease' }}
          onClick={onToggle ? () => onToggle(p.region) : undefined}
          onMouseEnter={() => {
            setHover(p.region);
            onHover?.({ region: p.region, province: p.name });
          }}
          onMouseLeave={() => {
            setHover(null);
            onHover?.(null);
          }}
        >
          <title>{p.name}</title>
        </path>
      ))}
      {labels &&
        Object.entries(LABEL_AT).map(([id, [x, y]]) =>
          labels[id] ? (
            <text
              key={id}
              x={x}
              y={y}
              fontSize={15}
              fontWeight={800}
              fill="#1C1917"
              stroke="#FBF7F2"
              strokeWidth={4}
              paintOrder="stroke"
              style={{ pointerEvents: 'none' }}
            >
              {labels[id]}
            </text>
          ) : null,
        )}
    </svg>
  );
}
