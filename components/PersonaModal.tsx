'use client';

import { useEffect } from 'react';
import { formatRupiah, regionById } from '@/lib/data';
import type { Assignment, ClusterResult, Persona } from '@/lib/types';
import { VERSION_INK, choiceColor, choiceLabel } from '@/lib/ui';

interface Props {
  persona: Persona;
  assignment?: Assignment;
  result?: ClusterResult;
  onClose: () => void;
}

export default function PersonaModal({ persona: p, assignment: a, result, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const region = regionById(p.regionId);
  const comment = result?.comments.find((c) => c.personaId === p.id);
  const reason = a && a.choice !== 'skip' ? result?.reasons[a.choice] : undefined;

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="pm-title" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <div className="avatar" style={{ background: choiceColor(a?.choice), color: a?.choice === 'B' || a?.choice === 'skip' ? '#1C1917' : '#fff' }}>
            {p.name[0]}
          </div>
          <div className="stack" style={{ gap: 2 }}>
            <h2 id="pm-title" className="h2" style={{ fontSize: 20 }}>
              {p.name}, {p.age}
            </h2>
            <span className="small">
              {p.city}, {p.province}
            </span>
          </div>
        </div>
        <dl className="kv">
          <dt>Jenis kelamin</dt>
          <dd>{p.gender === 'L' ? 'Laki-laki' : 'Perempuan'}</dd>
          <dt>Wilayah</dt>
          <dd>{region.name}</dd>
          <dt>Pendapatan</dt>
          <dd style={{ textTransform: 'capitalize' }}>{p.incomeTier}</dd>
          <dt>Belanja/kapita</dt>
          <dd>{formatRupiah(region.spendingPerCapita)}/bln (wilayah)</dd>
          <dt>Keputusan</dt>
          <dd style={{ color: a && a.choice !== 'skip' ? VERSION_INK[a.choice] : '#57534E' }}>
            {a ? `${choiceLabel(a.choice)}${a.bought ? ' · membeli' : ''}` : 'belum menilai'}
          </dd>
        </dl>
        {comment && <div className="sugg">&ldquo;{comment.text}&rdquo;</div>}
        {reason && <p className="small">Alasan umum di kelompoknya: {reason}</p>}
        <p className="small">Persona sintetis, dibangun dari data demografi. Bukan orang sungguhan.</p>
        <button className="btn sm" onClick={onClose} autoFocus>
          Tutup
        </button>
      </div>
    </div>
  );
}
