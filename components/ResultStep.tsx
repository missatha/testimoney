'use client';

import { formatRupiah } from '@/lib/data';
import type { ContentVersion, Stats, Summary } from '@/lib/types';
import { VERSION_COLOR, VERSION_INK, VERSION_LIGHT, pct } from '@/lib/ui';

interface Props {
  stats: Stats;
  summary: Summary;
  versions: ContentVersion[];
  targetLabel: string;
  onMap: () => void;
  onRestart: () => void;
  onRerun: () => void;
}

export default function ResultStep({ stats, summary, versions, targetLabel, onMap, onRestart, onRerun }: Props) {
  const w = stats.winner;
  const maxBuy = Math.max(...stats.versions.map((v) => v.buyRate), 0.0001);
  const maxChoose = Math.max(...stats.versions.map((v) => v.chooseRate), 0.0001);
  const winnerVersion = versions.find((v) => v.id === w)!;
  const regions = [...stats.regions].sort((a, b) => b.total - a.total);
  const margin = (() => {
    const s = [...stats.versions].sort((a, b) => b.bought - a.bought);
    return s[1] ? (s[0].bought - s[1].bought) / Math.max(1, s[0].bought) : 1;
  })();
  const confidence = stats.total < 400 || margin < 0.15 ? 'Rendah' : 'Sedang';

  return (
    <div className="page">
      <div className="stack" style={{ gap: 20 }}>
        <div className="row">
          <section className="card dark" style={{ flex: '3 1 520px', minWidth: 0, padding: 26, flexDirection: 'row', flexWrap: 'wrap', gap: 28, alignItems: 'center' }}>
            <div className="stack" style={{ flex: '1 1 240px', gap: 10, width: 'auto' }}>
              <span className="pill" style={{ background: VERSION_COLOR[w], color: w === 'B' ? '#1C1917' : '#fff' }}>
                PEMENANG · VERSI {w}
              </span>
              <div className="big">
                {stats.multiplier.toFixed(1).replace('.', ',')}
                <small>× lebih laku</small>
              </div>
              <p style={{ fontSize: 15, lineHeight: 1.5, color: '#E7E5E4' }}>{summary.headline}</p>
              <p style={{ fontSize: 12, color: '#A8A29E' }}>
                {stats.total.toLocaleString('id-ID')} pembeli sintetis · {targetLabel}
                {summary.source === 'mock' ? ' · mode offline' : ''}
              </p>
            </div>
            <div className="stack" style={{ flex: '1 1 220px', gap: 12, width: 'auto' }}>
              {stats.versions.map((v) => (
                <div className="bar" key={`b${v.id}`}>
                  <span style={{ width: 56, fontWeight: 800 }}>Beli {v.id}</span>
                  <div className="track">
                    <div className="fill" style={{ width: `${(v.buyRate / maxBuy) * 100}%`, background: v.id === w ? VERSION_COLOR[v.id] : VERSION_LIGHT[v.id] }} />
                  </div>
                  <span style={{ width: 48, textAlign: 'right' }}>{pct(v.buyRate)}</span>
                </div>
              ))}
              {stats.versions.map((v) => (
                <div className="bar" key={`k${v.id}`}>
                  <span style={{ width: 56, fontWeight: 800 }}>Pilih {v.id}</span>
                  <div className="track">
                    <div className="fill" style={{ width: `${(v.chooseRate / maxChoose) * 100}%`, background: v.id === w ? VERSION_COLOR[v.id] : VERSION_LIGHT[v.id] }} />
                  </div>
                  <span style={{ width: 48, textAlign: 'right' }}>{pct(v.chooseRate, 0)}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="card" style={{ flex: '2 1 320px', minWidth: 0, padding: 22 }}>
            <h2 className="h2" style={{ fontSize: 17 }}>
              Kenapa {w} menang
            </h2>
            {summary.reasons.map((r, i) => (
              <div className="num" key={i}>
                <b style={{ color: VERSION_INK[w] }}>{i + 1}</b>
                <span>{r}</span>
              </div>
            ))}
            <p className="small">
              Konten pemenang: &ldquo;{winnerVersion.caption}&rdquo; · {formatRupiah(winnerVersion.price)}
            </p>
          </section>
        </div>

        <div className="grid3">
          <section className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <h2 className="h2">Per wilayah</h2>
              <button className="linkbtn" style={{ color: '#92400E' }} onClick={onMap}>
                Buka peta
              </button>
            </div>
            {regions.map((r) => (
              <div className="rrow" key={r.regionId}>
                <span>{r.regionName}</span>
                <span style={{ fontWeight: 800, color: r.winner === 'seri' ? '#57534E' : VERSION_INK[r.winner] }}>
                  {r.winner === 'seri' ? 'Seri' : `${r.winner} · ${pct(r.winnerShare, 0)}`}
                </span>
              </div>
            ))}
          </section>
          <section className="card">
            <h2 className="h2">Saran revisi</h2>
            {summary.suggestions.map((s, i) => (
              <div className="sugg" key={i}>
                {s}
              </div>
            ))}
          </section>
          <section className="card" style={{ gap: 14 }}>
            <h2 className="h2">Seberapa yakin?</h2>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              <div className="ring" aria-hidden="true" />
              <div className="stack" style={{ gap: 2 }}>
                <strong style={{ fontSize: 18 }}>{confidence}</strong>
                <span className="small" style={{ lineHeight: 1.4 }}>
                  Belum dikalibrasi dengan data penjualanmu. Selisih pemenang {pct(margin, 0)}.
                </span>
              </div>
            </div>
            <button className="btn ghost sm" onClick={onRerun}>
              Jalankan ulang dengan panel baru
            </button>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn ghost sm" style={{ flex: 1 }} onClick={onRestart}>
                Uji ulang
              </button>
              <button className="btn sm" style={{ flex: 1 }} onClick={onMap}>
                Lihat peta
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
