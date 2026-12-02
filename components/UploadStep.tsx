'use client';

import { useRef } from 'react';
import { AGE_BANDS, REGIONS } from '@/lib/data';
import { resizeImage } from '@/lib/image';
import type { ContentVersion, Target, VersionId } from '@/lib/types';
import { VERSION_COLOR, VERSION_INK, VERSION_SOFT } from '@/lib/ui';
import IndonesiaMap from './IndonesiaMap';

interface Props {
  versions: ContentVersion[];
  setVersions: (v: ContentVersion[]) => void;
  target: Target;
  setTarget: (t: Target) => void;
  onStart: () => void;
}

const NAMES = Object.fromEntries(REGIONS.map((r) => [r.id, r.name]));

export default function UploadStep({ versions, setVersions, target, setTarget, onStart }: Props) {
  const update = (id: VersionId, patch: Partial<ContentVersion>) =>
    setVersions(versions.map((v) => (v.id === id ? { ...v, ...patch } : v)));

  const toggleRegion = (id: string) => {
    const has = target.regionIds.includes(id);
    setTarget({ ...target, regionIds: has ? target.regionIds.filter((x) => x !== id) : [...target.regionIds, id] });
  };
  const toggleAge = (id: string) => {
    const has = target.ageBands.includes(id);
    setTarget({ ...target, ageBands: has ? target.ageBands.filter((x) => x !== id) : [...target.ageBands, id] });
  };

  const fills = Object.fromEntries(
    REGIONS.map((r) => [r.id, target.regionIds.length === 0 || target.regionIds.includes(r.id) ? '#1C1917' : '#D6D3D1']),
  );
  const ready = versions.length >= 2 && versions.every((v) => v.caption.trim() || v.image);

  return (
    <div className="page">
      <section className="main">
        <div className="stack" style={{ gap: 4 }}>
          <h1 className="h1">Mana yang bikin orang beli?</h1>
          <p className="lead">Unggah 2–3 versi konten jualan. Kami ujikan ke ribuan pembeli sintetis Indonesia.</p>
        </div>
        <div className="grid3">
          {versions.map((v) => (
            <VersionCard
              key={v.id}
              v={v}
              onChange={(p) => update(v.id, p)}
              onRemove={v.id === 'C' ? () => setVersions(versions.filter((x) => x.id !== 'C')) : undefined}
            />
          ))}
          {versions.length < 3 && (
            <button className="addv" onClick={() => setVersions([...versions, { id: 'C', caption: '', price: versions[0]?.price ?? 0 }])}>
              <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Tambah versi C
              <span className="small">opsional</span>
            </button>
          )}
        </div>
        <div className="tip">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B45309" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16h.01" />
          </svg>
          Tips: ubah satu hal saja per versi (foto, caption, atau harga) supaya jelas apa yang membuat pembeli tertarik.
        </div>
      </section>

      <aside className="side">
        <section className="card">
          <h2 className="h2">Uji ke wilayah mana?</h2>
          <IndonesiaMap fills={fills} onToggle={toggleRegion} names={NAMES} ariaLabel="Peta pilihan wilayah. Klik wilayah untuk memilih." />
          <div className="chips">
            <button className={`chip ${target.regionIds.length === 0 ? 'on' : ''}`} onClick={() => setTarget({ ...target, regionIds: [] })}>
              Seluruh Indonesia
            </button>
            {REGIONS.map((r) => (
              <button key={r.id} className={`chip ${target.regionIds.includes(r.id) ? 'on' : ''}`} onClick={() => toggleRegion(r.id)}>
                {r.name}
              </button>
            ))}
          </div>
        </section>
        <section className="card">
          <h2 className="h2">Siapa pembelinya?</h2>
          <div className="chips">
            <button className={`chip ${target.ageBands.length === 0 ? 'on' : ''}`} onClick={() => setTarget({ ...target, ageBands: [] })}>
              Semua usia
            </button>
            {AGE_BANDS.map((b) => (
              <button key={b.id} className={`chip ${target.ageBands.includes(b.id) ? 'on' : ''}`} onClick={() => toggleAge(b.id)}>
                {b.label}
              </button>
            ))}
          </div>
          <label htmlFor="jml" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
            <span>Jumlah pembeli</span>
            <span>{target.total.toLocaleString('id-ID')}</span>
          </label>
          <input
            id="jml"
            type="range"
            min={200}
            max={5000}
            step={100}
            value={target.total}
            onChange={(e) => setTarget({ ...target, total: Number(e.target.value) })}
            style={{ width: '100%', accentColor: '#1C1917' }}
          />
        </section>
        <button className="btn" onClick={onStart} disabled={!ready}>
          Uji ke {target.total.toLocaleString('id-ID')} pembeli
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
        {!ready && <p className="small" style={{ textAlign: 'center' }}>Isi minimal foto atau caption di setiap versi.</p>}
      </aside>
    </div>
  );
}

function VersionCard({ v, onChange, onRemove }: { v: ContentVersion; onChange: (p: Partial<ContentVersion>) => void; onRemove?: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const pick = async (f?: File) => {
    if (!f) return;
    try {
      onChange({ image: await resizeImage(f) });
    } catch (e) {
      alert((e as Error).message);
    }
  };
  return (
    <article className="vcard" style={{ borderColor: VERSION_COLOR[v.id] }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="vtag" style={{ color: VERSION_INK[v.id] }}>
          VERSI {v.id}
        </span>
        {onRemove && (
          <button className="linkbtn" onClick={onRemove}>
            Hapus
          </button>
        )}
      </div>
      <button
        type="button"
        className="drop"
        style={{ background: VERSION_SOFT[v.id], color: VERSION_INK[v.id] }}
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          pick(e.dataTransfer.files?.[0]);
        }}
        aria-label={`Unggah foto produk versi ${v.id}`}
      >
        {v.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.image} alt={`Foto produk versi ${v.id}`} />
        ) : (
          <span>
            [Foto produk {v.id}]
            <br />
            seret atau klik untuk unggah
          </span>
        )}
      </button>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
      {v.image && (
        <button className="linkbtn" onClick={() => onChange({ image: undefined })}>
          Hapus foto
        </button>
      )}
      <label className="label" htmlFor={`cap${v.id}`}>
        Caption
      </label>
      <textarea id={`cap${v.id}`} className="field" rows={3} value={v.caption} onChange={(e) => onChange({ caption: e.target.value })} />
      <label className="label" htmlFor={`hrg${v.id}`}>
        Harga (Rp)
      </label>
      <input
        id={`hrg${v.id}`}
        className="field price"
        inputMode="numeric"
        value={v.price ? v.price.toLocaleString('id-ID') : ''}
        onChange={(e) => onChange({ price: Number(e.target.value.replace(/\D/g, '')) || 0 })}
      />
    </article>
  );
}
