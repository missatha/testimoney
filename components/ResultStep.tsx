'use client';

import { formatRupiah } from '@/lib/data';
import type { ContentVersion, Critique, Stats, Summary } from '@/lib/types';
import { VERSION_COLOR, VERSION_INK, VERSION_LIGHT, pct } from '@/lib/ui';
import { num, useT } from '@/lib/i18n';
import { regionName } from '@/lib/labels';

interface Props {
  stats: Stats;
  summary: Summary;
  versions: ContentVersion[];
  targetLabel: string;
  critique: Critique | null;
  criticBusy: boolean;
  onCritic: () => void;
  onRetestC: () => void;
  onMap: () => void;
  onLab: () => void;
  reviews: { praise: { text: string; who: string }[]; objections: { text: string; who: string }[] };
  onRestart: () => void;
  onRerun: () => void;
}

export default function ResultStep(props: Props) {
  const { stats, summary, versions, targetLabel, critique, criticBusy, onCritic, onRetestC, onMap, onLab, reviews, onRestart, onRerun } = props;
  const { t } = useT();
  const w = stats.winner;
  const maxBuy = Math.max(...stats.versions.map((v) => v.buyRate), 0.0001);
  const maxChoose = Math.max(...stats.versions.map((v) => v.chooseRate), 0.0001);
  const winnerVersion = versions.find((v) => v.id === w)!;
  const regions = [...stats.regions].sort((a, b) => b.total - a.total);
  const conf = stats.confidence;
  const level = !conf
    ? t('Medium', 'Sedang')
    : conf.winRate >= 0.9
      ? t('High', 'Tinggi')
      : conf.winRate >= 0.7
        ? t('Medium', 'Sedang')
        : t('Low', 'Rendah');
  const ringDeg = Math.round((conf?.winRate ?? 0.5) * 360);
  const cWon = versions.find((v) => v.id === 'C')?.byCritic && w === 'C';

  return (
    <div className="page">
      <div className="stack" style={{ gap: 20 }}>
        <div className="row">
          <section className="card dark" style={{ flex: '3 1 520px', minWidth: 0, padding: 26, flexDirection: 'row', flexWrap: 'wrap', gap: 28, alignItems: 'center' }}>
            <div className="stack" style={{ flex: '1 1 240px', gap: 10, width: 'auto' }}>
              <span className="pill" style={{ background: VERSION_COLOR[w], color: w === 'B' ? '#1C1917' : '#fff' }}>
                {t('WINNER · VERSION', 'PEMENANG · VERSI')} {w}
                {cWon ? t(' · BY CRITIC', ' · RACIKAN AGEN KRITIK') : ''}
              </span>
              <div className="big">
                {num(stats.multiplier, 1)}
                <small>{t('× more sales', '× lebih laku')}</small>
              </div>
              <p style={{ fontSize: 15, lineHeight: 1.5, color: '#E7E5E4' }}>{summary.headline}</p>
              <p style={{ fontSize: 12, color: '#A8A29E' }}>
                {num(stats.total)} {t('synthetic shoppers', 'warga sintetis')} · {targetLabel}
                {summary.source === 'mock' ? t(' · offline mode', ' · mode offline') : ''}
              </p>
            </div>
            <div className="stack" style={{ flex: '1 1 220px', gap: 12, width: 'auto' }}>
              {stats.versions.map((v) => (
                <div className="bar" key={`b${v.id}`}>
                  <span style={{ width: 56, fontWeight: 800 }}>
                    {t('Buy', 'Beli')} {v.id}
                  </span>
                  <div className="track">
                    <div className="fill" style={{ width: `${(v.buyRate / maxBuy) * 100}%`, background: v.id === w ? VERSION_COLOR[v.id] : VERSION_LIGHT[v.id] }} />
                  </div>
                  <span style={{ width: 48, textAlign: 'right' }}>{pct(v.buyRate)}</span>
                </div>
              ))}
              {stats.versions.map((v) => (
                <div className="bar" key={`k${v.id}`}>
                  <span style={{ width: 56, fontWeight: 800 }}>
                    {t('Pick', 'Pilih')} {v.id}
                  </span>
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
              {t(`Why ${w} won`, `Kenapa ${w} menang`)}
            </h2>
            {summary.reasons.map((r, i) => (
              <div className="num" key={i}>
                <b style={{ color: VERSION_INK[w] }}>{i + 1}</b>
                <span>{r}</span>
              </div>
            ))}
            <p className="small">
              {t('Winning content', 'Konten pemenang')}: &ldquo;{winnerVersion.caption}&rdquo; · {formatRupiah(winnerVersion.price)}
            </p>
          </section>
        </div>

        {/* CRITIC */}
        <section className="critic">
          <div className="critic-head">
            <div className="critic-badge" aria-hidden="true">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1C1917" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </div>
            <div className="stack" style={{ gap: 2, flex: 1 }}>
              <h2 className="h2" style={{ fontSize: 18 }}>
                {t('Critic Agent', 'Agen Kritik')}
              </h2>
              <span className="small">{t('Reads every shopper comment, gives honest critique, then writes Version C.', 'Baca semua komentar warga, kasih kritik jujur, lalu racik Versi C.')}</span>
            </div>
            {!critique && (
              <button className="btn sm" onClick={onCritic} disabled={criticBusy} style={{ background: '#F59E0B', borderColor: '#F59E0B', color: '#1C1917' }}>
                {criticBusy ? t('Critic is reading…', 'Agen Kritik lagi baca…') : t('Ask the Critic', 'Minta kritik')}
              </button>
            )}
          </div>
          {critique && (
            <div className="critic-body">
              <div className="stack" style={{ gap: 10, flex: '1 1 320px' }}>
                <h3 className="h2" style={{ fontSize: 15 }}>
                  {t('Critic notes', 'Catatan Agen Kritik')}
                </h3>
                <ol className="critic-notes">
                  {critique.notes.map((n, i) => (
                    <li key={i}>{n}</li>
                  ))}
                </ol>
                {critique.risks.length > 0 ? (
                  <div className="risk">
                    <strong>{t('Risky claims', 'Klaim berisiko')}</strong>
                    {critique.risks.map((r, i) => (
                      <p key={i}>
                        {t('Version', 'Versi')} {r.versionId}: &ldquo;{r.phrase}&rdquo;. {r.note}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="small">
                    {t('Claim check: clear, no risky claims (halal, BPOM, cures, etc.).', 'Cek klaim: aman, nggak ada klaim berisiko (halal, BPOM, menyembuhkan, dll).')}
                  </p>
                )}
              </div>
              <div className="versionc">
                <span className="vtag" style={{ color: VERSION_INK.C }}>
                  {t('VERSION C · BY CRITIC', 'VERSI C · RACIKAN AGEN KRITIK')}
                </span>
                <p style={{ fontSize: 16, lineHeight: 1.45, fontWeight: 600 }}>&ldquo;{critique.versionC.caption}&rdquo;</p>
                <div className="rrow">
                  <span>{t('Price', 'Harga')}</span>
                  <strong>{formatRupiah(critique.versionC.price)}</strong>
                </div>
                <p className="small" style={{ lineHeight: 1.45 }}>
                  {t('Visual direction', 'Arahan visual')}: {critique.versionC.visualTip}
                </p>
                <button className="btn sm" onClick={onRetestC}>
                  {t('Retest with Version C', 'Uji ulang dengan Versi C')}
                </button>
                <span className="small">
                  {t(
                    `Uses Version ${w}'s visual for now. Swap it in the Upload step once you have a new photo.`,
                    `Visual sementara pakai punya Versi ${w}. Ganti di langkah Unggah kalau sudah ada foto baru.`
                  )}
                </span>
              </div>
            </div>
          )}
        </section>

        <section className="lab-banner">
          <div className="stack" style={{ gap: 4, flex: '1 1 360px' }}>
            <span className="eyebrow" style={{ color: '#FBD38D', marginBottom: 0 }}>
              {t('Strategy Lab', 'Lab Strategi')}
            </span>
            <h2 style={{ fontSize: 22, fontWeight: 800 }}>
              {t('You know the content. Now: price, competitors, regions, launch.', 'Udah tahu kontennya. Sekarang: harga, kompetitor, wilayah, peluncuran.')}
            </h2>
            <span style={{ color: '#D6D3D1', fontSize: 14 }}>
              {t(
                'Dynamic pricing · Competitor war · Viral & launch · Regional · Crisis · Packaging · Trend radar · Autopilot',
                'Harga dinamis · Perang kompetitor · Viral & peluncuran · Wilayah · Krisis · Kemasan · Radar tren · Rekomendasi'
              )}
            </span>
          </div>
          <button className="btn cta-amber" onClick={onLab}>
            {t('Open Strategy Lab', 'Buka Lab Strategi')}
          </button>
        </section>

        <div className="grid2">
          <section className="card">
            <h2 className="h2">{t('Predicted reviews: what people will praise', 'Prediksi ulasan: yang bakal dipuji')}</h2>
            {reviews.praise.map((r, i) => (
              <div key={i} className="review good">
                <p>&ldquo;{r.text}&rdquo;</p>
                <span>{r.who}</span>
              </div>
            ))}
          </section>
          <section className="card">
            <h2 className="h2">{t('Predicted reviews: buyer objections', 'Prediksi ulasan: keberatan pembeli')}</h2>
            {reviews.objections.length ? (
              reviews.objections.map((r, i) => (
                <div key={i} className="review bad">
                  <p>&ldquo;{r.text}&rdquo;</p>
                  <span>{r.who}</span>
                </div>
              ))
            ) : (
              <p className="small">{t('No standout objections yet.', 'Belum ada keberatan yang menonjol.')}</p>
            )}
          </section>
        </div>

        <div className="grid3">
          <section className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <h2 className="h2">{t('By region', 'Tiap daerah')}</h2>
              <button className="linkbtn" style={{ color: '#92400E' }} onClick={onMap}>
                {t('Open map', 'Buka peta')}
              </button>
            </div>
            {regions.map((r) => (
              <div className="rrow" key={r.regionId}>
                <span>{regionName({ id: r.regionId, name: r.regionName })}</span>
                <span style={{ fontWeight: 800, color: r.winner === 'seri' ? '#57534E' : VERSION_INK[r.winner] }}>
                  {r.winner === 'seri' ? t('Tie', 'Seri') : `${r.winner} · ${pct(r.winnerShare, 0)}`}
                </span>
              </div>
            ))}
          </section>
          <section className="card">
            <h2 className="h2">{t('To sell even more', 'Biar makin laku')}</h2>
            {summary.suggestions.map((s, i) => (
              <div className="sugg" key={i}>
                {s}
              </div>
            ))}
          </section>
          <section className="card" style={{ gap: 14 }}>
            <h2 className="h2">{t('How sure are we?', 'Seberapa yakin kami?')}</h2>
            <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
              <div className="ring2" style={{ background: `conic-gradient(#1C1917 ${ringDeg}deg, #E7E0D6 0)` }} aria-hidden="true">
                <span>{conf ? Math.round(conf.winRate * 100) : '–'}%</span>
              </div>
              <div className="stack" style={{ gap: 2 }}>
                <strong style={{ fontSize: 18 }}>{level}</strong>
                <span className="small" style={{ lineHeight: 1.45 }}>
                  {conf
                    ? t(
                        `Resampled 300×, Version ${w} still wins ${Math.round(conf.winRate * 100)}% of the time. Its purchase rate is roughly ${pct(conf.low)}–${pct(conf.high)}.`,
                        `Diacak ulang 300×, Versi ${w} tetap menang ${Math.round(conf.winRate * 100)}% kali. Tingkat belinya kira-kira ${pct(conf.low)}–${pct(conf.high)}.`
                      )
                    : t('Not calculated yet.', 'Belum dihitung.')}
                </span>
              </div>
            </div>
            <span className="small">{t("Hasn't learned from your sales data yet.", 'Belum belajar dari data penjualanmu.')}</span>
            <button className="btn ghost sm" onClick={onRerun}>
              {t('Rerun with new crowd', 'Ulangi dengan warga baru')}
            </button>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn ghost sm" style={{ flex: 1 }} onClick={onRestart}>
                {t('Edit content', 'Ubah konten')}
              </button>
              <button className="btn sm" style={{ flex: 1 }} onClick={onMap}>
                {t('Open map', 'Buka peta')}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
