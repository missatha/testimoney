'use client';

import { useMemo, useState } from 'react';
import { AGE_BANDS, REGIONS } from '@/lib/data';
import { buildPanel } from '@/lib/personas';
import type { IncomeTier } from '@/lib/types';
import { Portrait } from './Faces';
import PersonaModal from './PersonaModal';

const TIERS: IncomeTier[] = ['rendah', 'menengah', 'atas'];
const PAGE = 48;

export default function CrowdExplorer() {
  const panel = useMemo(() => buildPanel({ regionIds: [], ageBands: [], total: 1000, moments: [] }, 2026), []);
  const [region, setRegion] = useState('');
  const [age, setAge] = useState('');
  const [tier, setTier] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [sel, setSel] = useState<number | null>(null);

  const list = panel.personas.filter(
    (p) => (!region || p.regionId === region) && (!age || p.ageBand === age) && (!tier || p.incomeTier === tier),
  );
  const occ = useMemo(() => {
    const m: Record<string, number> = {};
    list.forEach((p) => (m[p.occupation] = (m[p.occupation] ?? 0) + 1));
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [list]);
  const female = list.filter((p) => p.gender === 'P').length;
  const selected = sel !== null ? panel.personas.find((p) => p.id === sel) : undefined;

  const chip = (on: boolean, label: string, onClick: () => void) => (
    <button key={label} className={`chip ${on ? 'on' : ''}`} onClick={onClick}>
      {label}
    </button>
  );

  return (
    <div className="lsec" style={{ paddingTop: 40 }}>
      <span className="eyebrow">Crowd</span>
      <h1 className="lh2">Kenalan sama 1.000 warga kami.</h1>
      <p className="lsub">
        Komposisinya ngikutin jumlah penduduk dan kebiasaan belanja online tiap daerah. Klik siapa aja buat lihat isi kepalanya.
      </p>

      <div className="card" style={{ marginTop: 24, gap: 14 }}>
        <div className="filter-row">
          <span className="label">Region</span>
          <div className="chips">
            {chip(!region, 'Semua', () => setRegion(''))}
            {REGIONS.map((r) => chip(region === r.id, r.name, () => setRegion(r.id)))}
          </div>
        </div>
        <div className="filter-row">
          <span className="label">Age</span>
          <div className="chips">
            {chip(!age, 'Semua', () => setAge(''))}
            {AGE_BANDS.map((b) => chip(age === b.id, b.label, () => setAge(b.id)))}
          </div>
        </div>
        <div className="filter-row">
          <span className="label">Income</span>
          <div className="chips">
            {chip(!tier, 'Semua', () => setTier(''))}
            {TIERS.map((t) => chip(tier === t, t[0].toUpperCase() + t.slice(1), () => setTier(t)))}
          </div>
        </div>
      </div>

      <div className="crowd-stats">
        <div>
          <strong>{list.length.toLocaleString('id-ID')}</strong>
          <span>warga cocok</span>
        </div>
        <div>
          <strong>{list.length ? Math.round((female / list.length) * 100) : 0}%</strong>
          <span>perempuan</span>
        </div>
        <div style={{ flex: 2 }}>
          <span>Pekerjaan terbanyak</span>
          <strong style={{ fontSize: 15 }}>{occ.map(([o, n]) => `${o} (${n})`).join(' · ') || '–'}</strong>
        </div>
      </div>

      <div className="crowd-grid">
        {list.slice(0, shown).map((p) => (
          <button key={p.id} className="crowd-card" onClick={() => setSel(p.id)}>
            <Portrait p={p} size={64} />
            <strong>
              {p.name}, {p.age}
            </strong>
            <span>{p.occupation}</span>
            <span className="small">{p.city}</span>
          </button>
        ))}
      </div>
      {shown < list.length && (
        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <button className="btn ghost sm" onClick={() => setShown(shown + PAGE)}>
            Show more
          </button>
        </div>
      )}
      <p className="small" style={{ marginTop: 16 }}>
        Pekerjaan dan penampilan ilustrasi adalah perkiraan untuk memberi warna, bukan data statistik per orang.
      </p>
      {selected && <PersonaModal persona={selected} onClose={() => setSel(null)} />}
    </div>
  );
}
