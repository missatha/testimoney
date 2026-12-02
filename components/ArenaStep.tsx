'use client';

import type { Assignment, ClusterResult, ContentVersion, Persona } from '@/lib/types';
import { SKIP_COLOR, VERSION_COLOR, VERSION_INK, choiceColor, choiceLabel } from '@/lib/ui';

interface Props {
  personas: Persona[];
  assignments: Map<number, Assignment>;
  results: ClusterResult[];
  versions: ContentVersion[];
  targetLabel: string;
  ready: boolean;
  onResult: () => void;
  onPersona: (id: number) => void;
}

const ICONS = 200;

export default function ArenaStep({ personas, assignments, results, versions, targetLabel, ready, onResult, onPersona }: Props) {
  const total = personas.length;
  const judged = assignments.size;
  const perIcon = Math.max(1, Math.ceil(total / ICONS));
  const icons = personas.filter((_, i) => i % perIcon === 0);

  const counts = versions.map((v) => {
    let chosen = 0;
    let bought = 0;
    assignments.forEach((a) => {
      if (a.choice === v.id) {
        chosen++;
        if (a.bought) bought++;
      }
    });
    return { id: v.id, chosen, bought };
  });
  let skipped = 0;
  assignments.forEach((a) => a.choice === 'skip' && skipped++);

  const byId = new Map(personas.map((p) => [p.id, p]));
  const comments = results
    .flatMap((r) => r.comments)
    .slice(-6)
    .reverse();

  return (
    <div className="page">
      <section className="main">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
          <div className="stack" style={{ gap: 4, width: 'auto' }}>
            <h1 className="h1" style={{ fontSize: 30 }} aria-live="polite">
              {judged.toLocaleString('id-ID')} dari {total.toLocaleString('id-ID')} pembeli sudah menilai
            </h1>
            <p className="small">{targetLabel}</p>
          </div>
          {!ready && <span className="small" style={{ fontWeight: 700 }}>sedang berjalan…</span>}
        </div>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={judged}>
          <div style={{ width: `${(judged / Math.max(1, total)) * 100}%` }} />
        </div>

        <div className="card" style={{ gap: 16 }}>
          <div className="crowd">
            {icons.map((p) => {
              const a = assignments.get(p.id);
              const color = choiceColor(a?.choice);
              return (
                <button
                  key={p.id}
                  className={`person ${a?.bought ? 'buy' : ''}`}
                  onClick={() => onPersona(p.id)}
                  aria-label={`${p.name}, ${p.age} tahun, ${p.city}${a ? `, ${choiceLabel(a.choice)}` : ''}`}
                >
                  <span className="hd" style={{ background: color }} />
                  <span className="bd" style={{ background: color }} />
                </button>
              );
            })}
          </div>
          <div className="legend">
            {versions.map((v) => (
              <span key={v.id}>
                <span className="dot" style={{ background: VERSION_COLOR[v.id] }} />
                Pilih {v.id}
              </span>
            ))}
            <span>
              <span className="dot" style={{ background: SKIP_COLOR }} />
              Lewati
            </span>
            <span>
              <span className="dot" style={{ background: '#fff', boxShadow: '0 0 0 1.5px #1C1917' }} />
              Beli
            </span>
            <span className="small" style={{ fontWeight: 600 }}>
              1 ikon = {perIcon} pembeli · klik ikon untuk lihat profil
            </span>
          </div>
        </div>

        <div className={versions.length === 3 ? 'grid3' : 'grid3'} style={{ gridTemplateColumns: `repeat(${versions.length + 1}, minmax(0, 1fr))` }}>
          {counts.map((c) => (
            <div key={c.id} className="score" style={{ borderColor: VERSION_COLOR[c.id] }}>
              <span className="vtag" style={{ color: VERSION_INK[c.id] }}>
                VERSI {c.id}
              </span>
              <span className="n">{c.chosen.toLocaleString('id-ID')}</span>
              <span className="small">memilih {c.id} · {c.bought.toLocaleString('id-ID')} beli</span>
            </div>
          ))}
          <div className="score">
            <span className="vtag" style={{ color: '#57534E' }}>
              LEWATI
            </span>
            <span className="n">{skipped.toLocaleString('id-ID')}</span>
            <span className="small">scroll lewat</span>
          </div>
        </div>
      </section>

      <aside className="side">
        <h2 className="h2">Komentar langsung</h2>
        {comments.length === 0 && <p className="small">Menunggu kelompok pertama selesai menilai…</p>}
        {comments.map((c) => {
          const p = byId.get(c.personaId);
          if (!p) return null;
          const ink = c.choice === 'skip' ? '#57534E' : VERSION_INK[c.choice];
          return (
            <button key={`${c.personaId}-${c.text}`} className="bubble" style={{ textAlign: 'left', cursor: 'pointer' }} onClick={() => onPersona(p.id)}>
              <p>&ldquo;{c.text}&rdquo;</p>
              <span className="who" style={{ color: ink }}>
                {p.name}, {p.age} · {p.city} · {choiceLabel(c.choice)}
              </span>
            </button>
          );
        })}
        <button className="btn" onClick={onResult} disabled={!ready}>
          {ready ? 'Lihat hasil' : 'Menyusun hasil…'}
          {ready && (
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          )}
        </button>
        <p className="small" style={{ textAlign: 'center' }}>
          Simulasi untuk membantu keputusan, bukan ramalan pasti.
        </p>
      </aside>
    </div>
  );
}
