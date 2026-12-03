'use client';

import type { Assignment, ClusterResult, ContentVersion, Persona } from '@/lib/types';
import { SKIP_COLOR, VERSION_COLOR, VERSION_INK, choiceLabel } from '@/lib/ui';
import { Face } from './Faces';
import { num, useT } from '@/lib/i18n';
import { occLabel } from '@/lib/labels';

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

const ICONS = 180;

export default function ArenaStep({ personas, assignments, results, versions, targetLabel, ready, onResult, onPersona }: Props) {
  const { t } = useT();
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
  const comments = results.flatMap((r) => r.comments).slice(-5).reverse();

  return (
    <div className="page">
      <section className="main">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
          <div className="stack" style={{ gap: 4, width: 'auto' }}>
            <h1 className="h1" style={{ fontSize: 30 }} aria-live="polite">
              {t(`${num(judged)} of ${num(total)} shoppers have voted`, `${num(judged)} dari ${num(total)} warga sudah menilai`)}
            </h1>
            <p className="small">{targetLabel}</p>
          </div>
          {!ready && <span className="small" style={{ fontWeight: 700 }}>{t('thinking…', 'lagi pada mikir…')}</span>}
        </div>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={judged}>
          <div style={{ width: `${(judged / Math.max(1, total)) * 100}%` }} />
        </div>

        <div className="card" style={{ gap: 16 }}>
          <div className="crowd faces">
            {icons.map((p) => {
              const a = assignments.get(p.id);
              return (
                <button
                  key={p.id}
                  className="face-btn"
                  onClick={() => onPersona(p.id)}
                  aria-label={`${p.name}, ${p.age} ${t('years old', 'tahun')}, ${p.city}${a ? `, ${choiceLabel(a.choice)}${a.bought ? t(', bought', ', membeli') : ''}` : ''}`}
                >
                  <Face assignment={a} />
                </button>
              );
            })}
          </div>
          <div className="legend">
            {versions.map((v) => (
              <span key={v.id}>
                <span className="dot" style={{ background: VERSION_COLOR[v.id] }} />
                {t('Picks', 'Pilih')} {v.id}
              </span>
            ))}
            <span>
              <span className="dot" style={{ background: SKIP_COLOR }} />
              {t('Skip', 'Lewati')}
            </span>
            <span>{t('Big smile = bought', 'Senyum lebar = beli')}</span>
            <span className="small" style={{ fontWeight: 600 }}>
              {t(`1 face = ${perIcon} shoppers · click to meet them`, `1 wajah = ${perIcon} warga · klik buat kenalan`)}
            </span>
          </div>
        </div>

        <div className="grid3" style={{ gridTemplateColumns: `repeat(${versions.length + 1}, minmax(0, 1fr))` }}>
          {counts.map((c) => (
            <div key={c.id} className="score" style={{ borderColor: VERSION_COLOR[c.id] }}>
              <span className="vtag" style={{ color: VERSION_INK[c.id] }}>
                {t('VERSION', 'VERSI')} {c.id}
              </span>
              <span className="n">{num(c.chosen)}</span>
              <span className="small">
                {t(`chose ${c.id} · ${num(c.bought)} bought`, `memilih ${c.id} · ${num(c.bought)} beli`)}
              </span>
            </div>
          ))}
          <div className="score">
            <span className="vtag" style={{ color: '#57534E' }}>
              {t('SKIP', 'LEWATI')}
            </span>
            <span className="n">{num(skipped)}</span>
            <span className="small">{t('scrolled past', 'scroll lewat')}</span>
          </div>
        </div>
      </section>

      <aside className="side">
        <h2 className="h2">{t("Inside shoppers' heads", 'Isi kepala warga')}</h2>
        {comments.length === 0 && <p className="small">{t('Hold on, the first shoppers are looking…', 'Bentar, warga pertama lagi lihat-lihat…')}</p>}
        {comments.map((c) => {
          const p = byId.get(c.personaId);
          if (!p) return null;
          const ink = c.choice === 'skip' ? '#57534E' : VERSION_INK[c.choice];
          return (
            <button key={`${c.personaId}-${c.text}`} className="mind" onClick={() => onPersona(p.id)}>
              <div className="mind-head">
                <Face assignment={assignments.get(p.id)} size={30} />
                <span className="who" style={{ color: ink }}>
                  {p.name}, {p.age} · {occLabel(p.occupation)} · {p.city}
                </span>
              </div>
              {c.thoughts && (
                <ol className="thoughts">
                  {c.thoughts.map((x, i) => (
                    <li key={i} style={{ animationDelay: `${i * 0.45}s` }}>
                      <span>{[t('See', 'Lihat'), t('Weigh', 'Timbang'), t('Decide', 'Putuskan')][i]}</span>
                      {x}
                    </li>
                  ))}
                </ol>
              )}
              <p className="said" style={{ animationDelay: `${(c.thoughts?.length ?? 0) * 0.45}s` }}>
                &ldquo;{c.text}&rdquo;
              </p>
            </button>
          );
        })}
        <button className="btn" onClick={onResult} disabled={!ready}>
          {ready ? t('See results', 'Lihat hasil') : t('Crunching…', 'Lagi ngitung…')}
          {ready && (
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          )}
        </button>
        <p className="small" style={{ textAlign: 'center' }}>
          {t('Simulation results are decision support, not sales forecasts.', 'Ini simulasi, bukan dukun. Pakai buat bantu mutusin.')}
        </p>
      </aside>
    </div>
  );
}
