'use client';

import { useRef, useState } from 'react';
import { AGE_BANDS, REGIONS } from '@/lib/data';
import { processFile } from '@/lib/media';
import { MOMENTS, detectMoments } from '@/lib/moments';
import type { ContentKind, ContentVersion, Target, VersionId } from '@/lib/types';
import { VERSION_COLOR, VERSION_INK, VERSION_SOFT } from '@/lib/ui';
import IndonesiaMap from './IndonesiaMap';

interface Props {
  versions: ContentVersion[];
  setVersions: (v: ContentVersion[]) => void;
  target: Target;
  setTarget: (t: Target) => void;
  onStart: () => void;
}

const KIND_LABEL: Record<ContentKind, string> = { photo: 'Foto', poster: 'Pamflet', packaging: 'Kemasan', video: 'Video' };

export default function UploadStep({ versions, setVersions, target, setTarget, onStart }: Props) {
  const update = (id: VersionId, patch: Partial<ContentVersion>) => setVersions(versions.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  const toggle = (key: 'regionIds' | 'ageBands' | 'moments', id: string) => {
    const list = target[key];
    setTarget({ ...target, [key]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] });
  };
  const detected = detectMoments();

  const fills = Object.fromEntries(
    REGIONS.map((r) => [r.id, target.regionIds.length === 0 || target.regionIds.includes(r.id) ? '#B45309' : '#E7E0D6']),
  );
  const ready = versions.length >= 2 && versions.every((v) => v.caption.trim() || v.image);

  return (
    <div className="page">
      <section className="main">
        <div className="stack" style={{ gap: 4 }}>
          <h1 className="h1">Mana yang bikin orang beli?</h1>
          <p className="lead">Upload 2–3 versi konten: foto produk, pamflet, desain kemasan, atau video pendek. Nanti ribuan warga kami yang nilai.</p>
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
            <button className="addv" onClick={() => setVersions([...versions, { id: 'C', kind: 'photo', caption: '', price: versions[0]?.price ?? 0 }])}>
              <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Add version C
              <span className="small">opsional</span>
            </button>
          )}
        </div>
        <div className="tip">
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B45309" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16h.01" />
          </svg>
          Tips: ganti satu hal aja per versi (visual, caption, atau harga), biar jelas apa yang bikin orang tertarik.
        </div>
      </section>

      <aside className="side">
        <section className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <h2 className="h2">Momen hari ini</h2>
            <span className="small">terdeteksi otomatis</span>
          </div>
          <div className="chips">
            {MOMENTS.map((m) => (
              <button
                key={m.id}
                className={`chip ${target.moments.includes(m.id) ? 'on' : ''}`}
                onClick={() => toggle('moments', m.id)}
                title={m.desc}
              >
                {m.label}
                {detected.includes(m.id) && <span className="live-dot" aria-label="sedang berlangsung" />}
              </button>
            ))}
          </div>
          <p className="small" style={{ lineHeight: 1.45 }}>
            Warga menilai dengan kondisi ini di kepala. Titik hijau = sedang terjadi sekarang.
          </p>
        </section>
        <section className="card">
          <h2 className="h2">Mau dites ke daerah mana?</h2>
          <IndonesiaMap fills={fills} onToggle={(id) => toggle('regionIds', id)} ariaLabel="Peta pilihan wilayah. Klik wilayah untuk memilih." />
          <div className="chips">
            <button className={`chip ${target.regionIds.length === 0 ? 'on' : ''}`} onClick={() => setTarget({ ...target, regionIds: [] })}>
              Seluruh Indonesia
            </button>
            {REGIONS.map((r) => (
              <button key={r.id} className={`chip ${target.regionIds.includes(r.id) ? 'on' : ''}`} onClick={() => toggle('regionIds', r.id)}>
                {r.name}
              </button>
            ))}
          </div>
        </section>
        <section className="card">
          <h2 className="h2">Umur berapa pembelinya?</h2>
          <div className="chips">
            <button className={`chip ${target.ageBands.length === 0 ? 'on' : ''}`} onClick={() => setTarget({ ...target, ageBands: [] })}>
              Semua usia
            </button>
            {AGE_BANDS.map((b) => (
              <button key={b.id} className={`chip ${target.ageBands.includes(b.id) ? 'on' : ''}`} onClick={() => toggle('ageBands', b.id)}>
                {b.label}
              </button>
            ))}
          </div>
          <label htmlFor="jml" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
            <span>Jumlah warga</span>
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
            className="range"
          />
        </section>
        <button className="btn" onClick={onStart} disabled={!ready}>
          Run test · {target.total.toLocaleString('id-ID')} warga
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
        {!ready && (
          <p className="small" style={{ textAlign: 'center' }}>
            Tiap versi minimal ada visual atau caption ya.
          </p>
        )}
      </aside>
    </div>
  );
}

function VersionCard({ v, onChange, onRemove }: { v: ContentVersion; onChange: (p: Partial<ContentVersion>) => void; onRemove?: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try {
      onChange(await processFile(f));
    } catch (e) {
      alert((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const hasVisual = Boolean(v.image);
  return (
    <article className="vcard" style={{ borderColor: VERSION_COLOR[v.id] }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span className="vtag" style={{ color: VERSION_INK[v.id] }}>
          VERSI {v.id}
          {v.byCritic && <span className="critic-tag">dari Critic</span>}
        </span>
        {onRemove && (
          <button className="linkbtn" onClick={onRemove}>
            Remove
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
        aria-label={`Upload foto, pamflet, atau video untuk versi ${v.id}`}
      >
        {busy ? (
          <span>Lagi diproses…</span>
        ) : hasVisual ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={v.image} alt={`Visual versi ${v.id}`} style={{ objectFit: v.kind === 'poster' ? 'contain' : 'cover' }} />
            <span className="kind-badge">
              {KIND_LABEL[v.kind]}
              {v.kind === 'video' && v.durationSec ? ` · ${fmtDur(v.durationSec)} · ${v.frames?.length ?? 0} frame` : ''}
            </span>
          </>
        ) : (
          <span style={{ padding: 10 }}>
            <strong>Upload</strong>
            <br />
            foto, pamflet (JPG/PDF), atau video
            <br />
            <span style={{ fontSize: 11 }}>seret ke sini atau klik</span>
          </span>
        )}
      </button>
      {v.kind === 'video' && v.frames && v.frames.length > 1 && (
        <div className="frames" aria-label="Potongan gambar video yang dinilai">
          {v.frames.map((f, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={f} alt={`Frame ${i + 1}`} />
          ))}
        </div>
      )}
      {v.visualTip && !hasVisual && <p className="small" style={{ lineHeight: 1.4 }}>Arahan visual dari Critic: {v.visualTip}</p>}
      <input ref={fileRef} type="file" accept="image/*,video/*,application/pdf" hidden onChange={(e) => pick(e.target.files?.[0])} />
      {hasVisual && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {v.kind !== 'video' && (
            <div className="seg" role="group" aria-label="Jenis visual">
              {(['photo', 'poster', 'packaging'] as ContentKind[]).map((k) => (
                <button key={k} className={v.kind === k ? 'on' : ''} onClick={() => onChange({ kind: k })}>
                  {KIND_LABEL[k]}
                </button>
              ))}
            </div>
          )}
          <button className="linkbtn" onClick={() => onChange({ image: undefined, frames: undefined, durationSec: undefined, kind: 'photo' })}>
            Remove visual
          </button>
        </div>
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

function fmtDur(s: number): string {
  const m = Math.floor(s / 60);
  const r = Math.round(s % 60);
  return `${m}:${String(r).padStart(2, '0')}`;
}
