'use client';

import { useEffect, useRef, useState } from 'react';
import { askPersona } from '@/lib/client-api';
import { formatRupiah, regionById } from '@/lib/data';
import type { Assignment, ClusterResult, ContentVersion, Persona } from '@/lib/types';
import { VERSION_INK, choiceLabel } from '@/lib/ui';
import { Portrait } from './Faces';
import { useT } from '@/lib/i18n';
import { occLabel, regionName, tierLabel } from '@/lib/labels';

interface Props {
  persona: Persona;
  assignment?: Assignment;
  result?: ClusterResult;
  versions?: ContentVersion[];
  moments?: string[];
  onClose: () => void;
}

type Msg = { role: 'user' | 'persona'; text: string };

export default function PersonaModal({ persona: p, assignment: a, result, versions, moments = [], onClose }: Props) {
  const { t } = useT();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [msgs]);

  const region = regionById(p.regionId);
  const comment = result?.comments.find((c) => c.personaId === p.id);
  const reason = a && a.choice !== 'skip' ? result?.reasons[a.choice] : undefined;
  const thoughts =
    comment?.thoughts ??
    (a
      ? [
          a.choice === 'skip'
            ? t('Took a quick look, nothing stuck.', 'Lihat sekilas, belum ada yang nyangkut.')
            : t(`Version ${a.choice} caught my eye the most.`, `Versi ${a.choice} yang paling narik perhatian.`),
          reason ?? (p.incomeTier === 'rendah' ? t('Need to save this month.', 'Harus hemat bulan ini.') : t('The price still makes sense.', 'Harga masih masuk akal.')),
          a.choice === 'skip' ? t('Skip for now.', 'Skip dulu.') : a.bought ? t('Okay, checking out.', 'Oke, checkout.') : t('Saving it, will think again.', 'Simpan dulu, mikir lagi.'),
        ]
      : undefined);

  const send = async (text: string) => {
    if (!versions || !text.trim() || busy) return;
    const history = [...msgs, { role: 'user' as const, text: text.trim() }];
    setMsgs(history);
    setQ('');
    setBusy(true);
    const reply = await askPersona({ persona: p, regionName: region.name, versions, assignment: a, moments, history: msgs, question: text.trim() });
    setMsgs([...history, { role: 'persona', text: reply }]);
    setBusy(false);
  };

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal wide" role="dialog" aria-modal="true" aria-labelledby="pm-title" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <Portrait p={p} size={92} />
          <div className="stack" style={{ gap: 2 }}>
            <h2 id="pm-title" className="h2" style={{ fontSize: 22 }}>
              {p.name}, {p.age}
            </h2>
            <span className="small" style={{ fontSize: 14 }}>
              {occLabel(p.occupation)} · {p.city}, {p.province}
            </span>
            {a && (
              <span className="pill" style={{ marginTop: 6, background: '#F4EDE3', color: a.choice === 'skip' ? '#57534E' : VERSION_INK[a.choice] }}>
                {choiceLabel(a.choice)}
                {a.bought ? t(' · bought', ' · membeli') : ''}
              </span>
            )}
          </div>
        </div>

        <dl className="kv">
          <dt>{t('Gender', 'Jenis kelamin')}</dt>
          <dd>{p.gender === 'L' ? t('Male', 'Laki-laki') : t('Female', 'Perempuan')}</dd>
          <dt>{t('Region', 'Wilayah')}</dt>
          <dd>{regionName(region)}</dd>
          <dt>{t('Income', 'Pendapatan')}</dt>
          <dd style={{ textTransform: 'capitalize' }}>{tierLabel(p.incomeTier)}</dd>
          <dt>{t('Spending/capita', 'Belanja/kapita')}</dt>
          <dd>
            {formatRupiah(region.spendingPerCapita)}
            {t('/mo (region)', '/bln (wilayah)')}
          </dd>
        </dl>

        {thoughts && (
          <div className="stack" style={{ gap: 8 }}>
            <h3 className="h2" style={{ fontSize: 15 }}>
              {t('What they were thinking', 'Isi kepalanya')}
            </h3>
            <ol className="thoughts lg">
              {thoughts.map((x, i) => (
                <li key={i} style={{ animationDelay: `${i * 0.35}s` }}>
                  <span>{[t('See', 'Lihat'), t('Weigh', 'Timbang'), t('Decide', 'Putuskan')][i]}</span>
                  {x}
                </li>
              ))}
            </ol>
            {comment && <div className="sugg">&ldquo;{comment.text}&rdquo;</div>}
          </div>
        )}

        {versions && (
          <div className="stack" style={{ gap: 8 }}>
            <h3 className="h2" style={{ fontSize: 15 }}>
              Ask {p.name}
            </h3>
            <div className="chat">
              {msgs.length === 0 && (
                <div className="chips">
                  {[
                    t("Why didn't you buy?", 'Kenapa nggak jadi beli?'),
                    t('What price feels right to you?', 'Harga berapa yang pas buat kamu?'),
                    t('What makes you stop scrolling?', 'Apa yang bikin kamu berhenti scroll?'),
                  ].map((s) => (
                    <button key={s} className="chip" onClick={() => send(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              )}
              {msgs.map((m, i) => (
                <div key={i} className={`msg ${m.role}`}>
                  {m.text}
                </div>
              ))}
              {busy && <div className="msg persona typing">{p.name} {t('is typing…', 'lagi ngetik…')}</div>}
              <div ref={endRef} />
            </div>
            <form
              style={{ display: 'flex', gap: 8 }}
              onSubmit={(e) => {
                e.preventDefault();
                send(q);
              }}
            >
              <label htmlFor="askq" className="sr">
                {t('Question for', 'Pertanyaan untuk')} {p.name}
              </label>
              <input id="askq" className="field" placeholder={t(`Ask ${p.name} anything…`, `Tanya ${p.name} apa aja…`)} value={q} onChange={(e) => setQ(e.target.value)} />
              <button className="btn sm" type="submit" disabled={busy || !q.trim()}>
                {t('Ask', 'Tanya')}
              </button>
            </form>
          </div>
        )}

        <p className="small">{t('Synthetic shopper built from demographic data. Not a real person.', 'Warga sintetis yang dibuat dari data demografi. Bukan orang sungguhan.')}</p>
        <button className="btn ghost sm" onClick={onClose}>
          {t('Close', 'Tutup')}
        </button>
      </div>
    </div>
  );
}
