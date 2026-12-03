'use client';

import { REGIONS } from '@/lib/data';
import type { ContentVersion, Stats } from '@/lib/types';
import { SKIP_COLOR, VERSION_COLOR, VERSION_LIGHT, pct } from '@/lib/ui';
import IndonesiaMap from './IndonesiaMap';
import { num, useT } from '@/lib/i18n';
import { regionName } from '@/lib/labels';

const rn = (r: { regionId: string; regionName: string }) => regionName({ id: r.regionId, name: r.regionName });

interface Props {
  stats: Stats;
  versions: ContentVersion[];
  onBack: () => void;
}

export default function MapView({ stats, versions, onBack }: Props) {
  const { t } = useT();
  const fills: Record<string, string> = {};
  const labels: Record<string, string> = {};
  stats.regions.forEach((r) => {
    if (r.winner === 'seri') {
      fills[r.regionId] = SKIP_COLOR;
      labels[r.regionId] = `${rn(r)} · ${t('tie', 'seri')}`;
    } else {
      fills[r.regionId] = r.winnerShare >= 0.6 ? VERSION_COLOR[r.winner] : VERSION_LIGHT[r.winner];
      labels[r.regionId] = `${rn(r)} · ${r.winner} ${pct(r.winnerShare, 0)}`;
    }
  });
  const tested = new Set(stats.regions.map((r) => r.regionId));
  const winnersA = stats.regions.filter((r) => r.winner !== 'seri' && r.winner !== stats.winner).map(rn);
  const winnerRegions = stats.regions.filter((r) => r.winner === stats.winner).map(rn);

  return (
    <div className="page" style={{ flexDirection: 'column' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
        <button className="btn ghost sm" onClick={onBack} aria-label={t('Back to results', 'Kembali ke hasil')} style={{ width: 44, padding: 0 }}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
        </button>
        <h1 className="h1" style={{ fontSize: 28 }}>
          {t('Every region, a different taste.', 'Tiap daerah, beda selera.')}
        </h1>
      </div>
      <div className="row">
        <section className="card" style={{ flex: '999 1 560px', minWidth: 0, padding: 24, alignSelf: 'flex-start' }}>
          <IndonesiaMap fills={fills} labels={labels} ariaLabel={`${t('Winner map by region', 'Peta pemenang per wilayah')}. ${Object.values(labels).join('. ')}`} />
          <div className="legend">
            {versions.map((v) => (
              <span key={v.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 36, height: 12, borderRadius: 4, background: VERSION_COLOR[v.id] }} />
                <span style={{ width: 36, height: 12, borderRadius: 4, background: VERSION_LIGHT[v.id] }} />
                {t(`${v.id} wins (strong → slim)`, `${v.id} menang (kuat → tipis)`)}
              </span>
            ))}
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 36, height: 12, borderRadius: 4, background: SKIP_COLOR }} />
              {t('Tie', 'Seri')}
            </span>
            {tested.size < REGIONS.length && <span className="small">{t('Pale = not tested', 'Yang pucat = nggak ikut dites')}</span>}
          </div>
        </section>
        <aside className="side">
          <section className="card dark">
            <span className="small" style={{ color: '#D6D3D1', fontWeight: 700 }}>
              {t('CONCLUSION', 'KESIMPULAN')}
            </span>
            <strong style={{ fontSize: 30, lineHeight: 1.15 }}>{t(`Version ${stats.winner} wins overall`, `Versi ${stats.winner} menang secara keseluruhan`)}</strong>
            <p style={{ fontSize: 14, lineHeight: 1.5, color: '#E7E5E4' }}>
              {winnerRegions.length ? t(`Leads in ${winnerRegions.join(', ')}.`, `Unggul di ${winnerRegions.join(', ')}.`) : ''}{' '}
              {winnersA.length
                ? t(`Other versions are preferred in ${winnersA.join(', ')}.`, `Versi lain lebih disukai di ${winnersA.join(', ')}.`)
                : t('Wins consistently in every tested region.', 'Konsisten menang di semua wilayah yang diuji.')}
            </p>
          </section>
          <section className="card">
            <h2 className="h2">{t('Purchase share by region', 'Porsi pembelian per wilayah')}</h2>
            {stats.regions.map((r) => {
              const total = r.versions.reduce((a, v) => a + v.bought, 0) || 1;
              return (
                <div key={r.regionId} className="stack" style={{ gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span>{rn(r)}</span>
                    <span className="small">{num(r.total)} {t('shoppers', 'pembeli')}</span>
                  </div>
                  <div style={{ display: 'flex', height: 12, borderRadius: 999, overflow: 'hidden', background: '#EFE8DE' }}>
                    {r.versions.map((v) => (
                      <div key={v.id} title={`${v.id}: ${pct(v.bought / total, 0)}`} style={{ width: `${(v.bought / total) * 100}%`, background: VERSION_COLOR[v.id] }} />
                    ))}
                  </div>
                </div>
              );
            })}
            <p className="small">{t('Bar = which version was bought, out of all purchases in that region.', 'Bar = siapa yang dibeli, dari semua yang membeli di wilayah itu.')}</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
