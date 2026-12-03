'use client';

import { useMemo, useState } from 'react';
import { formatRupiah, REGIONS } from '@/lib/data';
import { calibrate, simulateMarket } from '@/lib/engine';
import { detectMoments } from '@/lib/moments';
import {
  autopilot,
  competitorWar,
  crisisScenarios,
  pricingSweep,
  regionalCaption,
  trendCalendar,
  viralSim,
  type Competitor,
  type CostInput,
} from '@/lib/strategy';
import type { Assignment, Cluster, ClusterResult, ContentVersion, Persona, Stats } from '@/lib/types';
import { VERSION_COLOR, VERSION_INK, VERSION_LIGHT, pct } from '@/lib/ui';
import IndonesiaMap from './IndonesiaMap';
import LineChart, { Legend } from './LineChart';
import { PackagingTab, RegionalPreferences, TrendSignals } from './LabExtras';
import { num, tr, useT } from '@/lib/i18n';
import { regionName } from '@/lib/labels';

type Tab = 'trend' | 'price' | 'war' | 'viral' | 'region' | 'crisis' | 'auto' | 'pack';
const TABS: { id: Tab; label: string; idn: string }[] = [
  { id: 'auto', label: 'Autopilot', idn: 'Rekomendasi' },
  { id: 'price', label: 'Dynamic Pricing', idn: 'Harga Dinamis' },
  { id: 'war', label: 'Competitor War', idn: 'Perang Kompetitor' },
  { id: 'viral', label: 'Viral & Launch', idn: 'Viral & Peluncuran' },
  { id: 'region', label: 'Regional', idn: 'Wilayah' },
  { id: 'crisis', label: 'Crisis', idn: 'Krisis' },
  { id: 'pack', label: 'Packaging', idn: 'Kemasan' },
  { id: 'trend', label: 'Trend Radar', idn: 'Radar Tren' },
];

interface Props {
  stats: Stats;
  versions: ContentVersion[];
  clusters: Cluster[];
  personas: Persona[];
  assignments: Map<number, Assignment>;
  results: ClusterResult[];
  moments: string[];
  onBack: () => void;
}

const rp = (n: number) => formatRupiah(n);
const rpk = (n: number) => (Math.abs(n) >= 1000 ? `${Math.round(n / 1000)}${tr('k', ' rb')}` : `${Math.round(n)}`);

export default function StrategyLab({ stats, versions, clusters, personas, assignments, results, moments, onBack }: Props) {
  const { t } = useT();
  const [tab, setTab] = useState<Tab>('auto');
  const winner = versions.find((v) => v.id === stats.winner)!;
  const winnerStats = stats.versions.find((v) => v.id === stats.winner)!;
  const calib = useMemo(
    () => calibrate(clusters, versions, moments, stats.winner, winnerStats.buyRate),
    [clusters, versions, moments, stats.winner, winnerStats.buyRate],
  );

  const [cost, setCost] = useState<CostInput>({
    cost: Math.round((winner.price * 0.45) / 500) * 500,
    feePct: 0.12,
    promoCost: 1500,
    fixedCost: 500000,
    discount: 0,
    bundle: false,
  });
  const pricing = useMemo(() => pricingSweep(clusters, winner, moments, calib, cost), [clusters, winner, moments, calib, cost]);

  return (
    <div className="page" style={{ flexDirection: 'column' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <button className="btn ghost sm" onClick={onBack} aria-label={t('Back to results', 'Kembali ke hasil')} style={{ width: 44, padding: 0 }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
          </button>
          <div>
            <span className="eyebrow" style={{ marginBottom: 2 }}>
              {t('Strategy Lab', 'Lab Strategi')}
            </span>
            <h1 className="h1" style={{ fontSize: 28 }}>
              {t('From test results to sales decisions', 'Dari hasil uji ke keputusan jualan')}
            </h1>
          </div>
        </div>
        <span className="small" style={{ maxWidth: 360 }}>
          {t(
            `Recalculated from Version ${stats.winner} and ${num(stats.total)} shoppers. All numbers are simulation indicators, not sales guarantees.`,
            `Dihitung ulang dari Versi ${stats.winner} dan ${num(stats.total)} warga. Semua angka = indikator simulasi, bukan jaminan penjualan.`
          )}
        </span>
      </div>

      <div className="lab-tabs" role="tablist">
        {TABS.map((x) => (
          <button key={x.id} role="tab" aria-selected={tab === x.id} className={`stab ${tab === x.id ? 'on' : ''}`} onClick={() => setTab(x.id)}>
            {t(x.label, x.idn)}
          </button>
        ))}
      </div>

      {tab === 'auto' && (
        <AutopilotTab
          personas={personas}
          assignments={assignments}
          clusters={clusters}
          winner={winner}
          bestPrice={pricing.best.price}
          marginPerUnit={pricing.best.marginPerUnit}
          stats={stats}
        />
      )}
      {tab === 'price' && <PricingTab pricing={pricing} cost={cost} setCost={setCost} />}
      {tab === 'war' && <WarTab clusters={clusters} winner={winner} moments={moments} calib={calib} />}
      {tab === 'viral' && <ViralTab personas={personas} assignments={assignments} buyRate={pricing.current.buyRate} />}
      {tab === 'region' && (
        <>
          <RegionTab stats={stats} winner={winner} />
          <RegionalPreferences stats={stats} clusters={clusters} results={results} winner={winner} />
        </>
      )}
      {tab === 'pack' && <PackagingTab stats={stats} versions={versions} />}
      {tab === 'crisis' && <CrisisTab clusters={clusters} winner={winner} moments={moments} calib={calib} />}
      {tab === 'trend' && (
        <>
          <TrendSignals />
          <TrendTab clusters={clusters} winner={winner} moments={moments} calib={calib} />
        </>
      )}
    </div>
  );
}

/* ---------------- Autopilot ---------------- */
function AutopilotTab(props: {
  personas: Persona[];
  assignments: Map<number, Assignment>;
  clusters: Cluster[];
  winner: ContentVersion;
  bestPrice: number;
  marginPerUnit: number;
  stats: Stats;
}) {
  const { t, lang } = useT();
  const [budget, setBudget] = useState(1000000);
  const [cpm, setCpm] = useState(15000);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ap = useMemo(() => autopilot({ ...props, budget, cpm }), [props, budget, cpm, lang]);
  const loseRegions = props.stats.regions
    .filter((r) => r.winner !== props.stats.winner && r.winner !== 'seri')
    .map((r) => regionName({ id: r.regionId, name: r.regionName }));
  return (
    <div className="stack" style={{ gap: 16 }}>
      <section className="card dark" style={{ gap: 14 }}>
        <span className="small" style={{ color: '#D6D3D1', fontWeight: 700 }}>
          {t('RECOMMENDED DECISION', 'KEPUTUSAN YANG DISARANKAN')}
        </span>
        <div className="auto-grid">
          <Decision k={t('Sell to', 'Jual ke')} v={ap.targets.slice(0, 2).map((x) => x.label).join(t(' and ', ' dan ')) || '-'} />
          <Decision k={t('Price', 'Harga')} v={rp(ap.price)} />
          <Decision k={t('Content', 'Konten')} v={`${t('Version', 'Versi')} ${props.winner.id}: "${ap.caption.slice(0, 60)}${ap.caption.length > 60 ? '…' : ''}"`} />
          <Decision k={t('Channel', 'Kanal')} v={ap.channel} note={t('working assumption by age', 'asumsi kerja per usia')} />
        </div>
      </section>

      <div className="row">
        <section className="card" style={{ flex: '2 1 460px', minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <h2 className="h2">{t('Ad budget allocation', 'Alokasi anggaran iklan')}</h2>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Num label={t('Budget', 'Anggaran')} value={budget} onChange={setBudget} step={100000} />
              <Num label={t('Cost / 1,000 views', 'Biaya / 1.000 tayangan')} value={cpm} onChange={setCpm} step={1000} />
            </div>
          </div>
          {ap.allocation.map((r) => (
            <div key={r.id} className="alloc">
              <span style={{ width: 150 }}>{r.name}</span>
              <div className="track light" style={{ flex: 1, height: 14, borderRadius: 999, background: '#EFE8DE', overflow: 'hidden' }}>
                <div style={{ width: `${(r.amount / budget) * 100}%`, height: '100%', background: '#B45309', borderRadius: 999 }} />
              </div>
              <strong style={{ width: 92, textAlign: 'right' }}>{rp(r.amount)}</strong>
              <span className="small" style={{ width: 90, textAlign: 'right' }}>
                ±{Math.round(r.orders)} {t('orders', 'order')}
              </span>
            </div>
          ))}
          <p className="small">
            {t(
              `Estimated total ~${Math.round(ap.totalOrders)} orders, gross profit ~${rp(ap.totalProfit)}. Cost per view is an assumption; replace it with your own ad data.`,
              `Perkiraan total ±${Math.round(ap.totalOrders)} order, untung kotor ±${rp(ap.totalProfit)}. Biaya per tayangan adalah asumsi, ganti sesuai data iklanmu.`
            )}
          </p>
        </section>
        <section className="card" style={{ flex: '1 1 320px', minWidth: 0 }}>
          <h2 className="h2">{t('Best-fit segments (PMF finder)', 'Segmen paling cocok (PMF finder)')}</h2>
          {ap.targets.map((x, i) => (
            <div key={x.id} className="rrow">
              <span>
                {i + 1}. {x.label}
              </span>
              <strong>
                {pct(x.rate)} {t('buy', 'beli')}
              </strong>
            </div>
          ))}
          <h2 className="h2" style={{ marginTop: 8 }}>
            {t('Expansion opportunities', 'Peluang ekspansi')}
          </h2>
          {ap.expansion.length ? (
            ap.expansion.map((r) => (
              <p key={r.id} className="small" style={{ fontSize: 14, lineHeight: 1.45 }}>
                <strong>{r.name}</strong>:{' '}
                {t(
                  `a small market in the panel, but its purchase rate is ${pct(r.rate)}. Worth testing with a small budget.`,
                  `pasarnya kecil di panel, tapi tingkat belinya ${pct(r.rate)}. Layak dites dengan budget kecil.`
                )}
              </p>
            ))
          ) : (
            <p className="small">{t('No small region stands out yet.', 'Belum ada wilayah kecil yang menonjol.')}</p>
          )}
        </section>
      </div>

      <section className="card">
        <h2 className="h2">{t('Next experiments', 'Eksperimen berikutnya')}</h2>
        <ol className="critic-notes">
          <li>
            {t(
              `Test ${rp(props.bestPrice)} vs the current ${rp(props.winner.price)} in real ads with a small budget.`,
              `Uji harga ${rp(props.bestPrice)} vs harga sekarang ${rp(props.winner.price)} di iklan sungguhan dengan budget kecil.`
            )}
          </li>
          <li>
            {loseRegions.length
              ? t(`Make dedicated content for ${loseRegions.join(', ')}, then retest.`, `Bikin konten khusus untuk ${loseRegions.join(', ')}, lalu tes ulang.`)
              : t('Test a short video version of the winning content.', 'Uji versi video pendek dari konten pemenang.')}
          </li>
          <li>{t('Record first-week sales and connect them to Testimoney for calibration.', 'Catat penjualan 7 hari pertama dan hubungkan ke Testimoney untuk kalibrasi.')}</li>
        </ol>
      </section>
    </div>
  );
}

function Decision({ k, v, note }: { k: string; v: string; note?: string }) {
  return (
    <div className="decision">
      <span>{k}</span>
      <strong>{v}</strong>
      {note && <em>{note}</em>}
    </div>
  );
}

function Num({ label, value, onChange, step, suffix }: { label: string; value: number; onChange: (n: number) => void; step: number; suffix?: string }) {
  const id = `n-${label.replace(/\W/g, '')}`;
  return (
    <label htmlFor={id} className="num">
      <span>{label}</span>
      <input id={id} className="field" type="number" min={0} step={step} value={value} onChange={(e) => onChange(Number(e.target.value) || 0)} />
      {suffix && <em>{suffix}</em>}
    </label>
  );
}

/* ---------------- Pricing ---------------- */
function PricingTab({ pricing, cost, setCost }: { pricing: ReturnType<typeof pricingSweep>; cost: CostInput; setCost: (c: CostInput) => void }) {
  const { t } = useT();
  const { points, best, liked, current, bepUnits, bepViews } = pricing;
  const series = [
    { name: t('Sold per 1,000 views', 'Terjual per 1.000 tayangan'), color: '#1E3A8A', values: points.map((p) => p.unitsPer1000) },
    { name: t('Profit per 1,000 views (Rp)', 'Untung per 1.000 tayangan (Rp)'), color: '#B45309', values: points.map((p) => p.profitPer1000), axis: 'right' as const },
  ];
  return (
    <div className="row">
      <section className="card" style={{ flex: '1 1 300px', minWidth: 0 }}>
        <h2 className="h2">{t('Your costs', 'Biaya kamu')}</h2>
        <Num label={t('COGS per unit (Rp)', 'HPP per unit (Rp)')} value={cost.cost} onChange={(v) => setCost({ ...cost, cost: v })} step={500} />
        <Num label={t('Marketplace fee (%)', 'Potongan marketplace (%)')} value={Math.round(cost.feePct * 100)} onChange={(v) => setCost({ ...cost, feePct: v / 100 })} step={1} />
        <Num label={t('Promo cost per unit (Rp)', 'Biaya promo per unit (Rp)')} value={cost.promoCost} onChange={(v) => setCost({ ...cost, promoCost: v })} step={500} />
        <Num label={t('Fixed campaign cost (Rp)', 'Biaya tetap kampanye (Rp)')} value={cost.fixedCost} onChange={(v) => setCost({ ...cost, fixedCost: v })} step={50000} />
        <label htmlFor="disc" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
          <span>{t('Discount', 'Diskon')}</span>
          <span>{Math.round(cost.discount * 100)}%</span>
        </label>
        <input id="disc" className="range" type="range" min={0} max={40} step={5} value={cost.discount * 100} onChange={(e) => setCost({ ...cost, discount: Number(e.target.value) / 100 })} />
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
          <input type="checkbox" checked={cost.bundle} onChange={(e) => setCost({ ...cost, bundle: e.target.checked })} />
          {t('Bundle: buy 2, save 10%', 'Bundling beli 2 hemat 10%')}
        </label>
      </section>
      <section className="card" style={{ flex: '2 1 520px', minWidth: 0 }}>
        <div className="kpis">
          <Kpi k={t('Most profitable price', 'Harga paling untung')} v={rp(best.price)} hi />
          <Kpi k={t('Most liked price', 'Harga paling disukai')} v={rp(liked.price)} />
          <Kpi k={t('Profit/unit at best price', 'Untung/unit di harga terbaik')} v={rp(best.marginPerUnit)} />
          <Kpi
            k={t('Break-even', 'Balik modal')}
            v={isFinite(bepUnits) ? `${bepUnits} ${t('units', 'unit')}` : t('loss', 'rugi')}
            sub={isFinite(bepViews) ? `±${num(bepViews)} ${t('views', 'tayangan')}` : undefined}
          />
        </div>
        <LineChart
          ariaLabel={t('Sales and profit curve by price', 'Kurva penjualan dan untung per harga')}
          xLabels={points.map((p) => rpk(p.price))}
          series={series}
          formatLeft={(v) => v.toFixed(0)}
          formatRight={(v) => rpk(v)}
          marker={{ index: points.indexOf(best), label: `${t('Most profitable', 'Paling untung')} ${rpk(best.price)}` }}
        />
        <Legend series={series} />
        <p className="small" style={{ lineHeight: 1.45 }}>
          {t(
            `Current price ${rp(current.price)}: ~${num(current.unitsPer1000, 1)} sold and ~${rp(current.profitPer1000)} profit per 1,000 views. The most liked price isn't always the most profitable.`,
            `Harga sekarang ${rp(current.price)}: ±${num(current.unitsPer1000, 1)} terjual dan untung ±${rp(current.profitPer1000)} per 1.000 tayangan. Harga yang paling disukai belum tentu paling untung.`
          )}
        </p>
      </section>
    </div>
  );
}

function Kpi({ k, v, sub, hi }: { k: string; v: string; sub?: string; hi?: boolean }) {
  return (
    <div className={`kpi ${hi ? 'hi' : ''}`}>
      <span>{k}</span>
      <strong>{v}</strong>
      {sub && <em>{sub}</em>}
    </div>
  );
}

/* ---------------- Competitor War ---------------- */
function WarTab({ clusters, winner, moments, calib }: { clusters: Cluster[]; winner: ContentVersion; moments: string[]; calib: number }) {
  const { t, lang } = useT();
  const [comp, setComp] = useState<Competitor>({
    name: t('Next-Door Sambal', 'Sambal Toko Sebelah'),
    caption: t('Spicy shallot sambal, great with everyday meals.', 'Sambal bawang pedas, enak buat lauk sehari-hari.'),
    price: Math.round((winner.price * 0.9) / 500) * 500,
    hasVisual: true,
  });
  const [drop, setDrop] = useState(0.1);
  const [disc, setDisc] = useState(0.1);
  const scen = useMemo(() => competitorWar(clusters, winner, comp, moments, calib, { compDrop: drop, ourDiscount: disc }), [clusters, winner, comp, moments, calib, drop, disc, lang]);
  const best = scen.slice(1).reduce((a, b) => (b.ourShare > a.ourShare ? b : a));
  return (
    <div className="row">
      <section className="card" style={{ flex: '1 1 300px', minWidth: 0 }}>
        <h2 className="h2">{t('Competitor product', 'Produk kompetitor')}</h2>
        <label className="label" htmlFor="cn">
          {t('Name', 'Nama')}
        </label>
        <input id="cn" className="field" value={comp.name} onChange={(e) => setComp({ ...comp, name: e.target.value })} />
        <label className="label" htmlFor="cc">
          {t('Their caption', 'Caption mereka')}
        </label>
        <textarea id="cc" className="field" rows={3} value={comp.caption} onChange={(e) => setComp({ ...comp, caption: e.target.value })} />
        <Num label={t('Their price (Rp)', 'Harga mereka (Rp)')} value={comp.price} onChange={(v) => setComp({ ...comp, price: v })} step={500} />
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
          <input type="checkbox" checked={comp.hasVisual} onChange={(e) => setComp({ ...comp, hasVisual: e.target.checked })} />
          {t('They use a product photo', 'Mereka pakai foto produk')}
        </label>
        <label htmlFor="drop" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
          <span>{t('If they cut their price', 'Kalau mereka turun harga')}</span>
          <span>{Math.round(drop * 100)}%</span>
        </label>
        <input id="drop" className="range" type="range" min={5} max={40} step={5} value={drop * 100} onChange={(e) => setDrop(Number(e.target.value) / 100)} />
        <label htmlFor="ourd" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
          <span>{t('Our discount response', 'Balasan diskon kita')}</span>
          <span>{Math.round(disc * 100)}%</span>
        </label>
        <input id="ourd" className="range" type="range" min={0} max={30} step={5} value={disc * 100} onChange={(e) => setDisc(Number(e.target.value) / 100)} />
      </section>
      <section className="card" style={{ flex: '2 1 520px', minWidth: 0 }}>
        <h2 className="h2">{t('Who do buyers pick?', 'Siapa yang dipilih pembeli?')}</h2>
        {scen.map((s) => (
          <div key={s.label} className="war-row">
            <span className="war-label">{s.label}</span>
            <div className="war-bar" aria-label={t(`Us ${pct(s.ourShare, 0)}, competitor ${pct(1 - s.ourShare, 0)}`, `Kita ${pct(s.ourShare, 0)}, kompetitor ${pct(1 - s.ourShare, 0)}`)}>
              <div style={{ width: `${s.ourShare * 100}%`, background: VERSION_COLOR[winner.id] }}>
                <span>
                  {t('Us', 'Kita')} {pct(s.ourShare, 0)}
                </span>
              </div>
              <div style={{ width: `${(1 - s.ourShare) * 100}%`, background: '#D6D3D1' }}>
                <span style={{ color: '#1C1917' }}>{pct(1 - s.ourShare, 0)}</span>
              </div>
            </div>
          </div>
        ))}
        <div className="tip" style={{ marginTop: 4 }}>
          {t('Best response if they slash prices', 'Balasan terbaik kalau mereka banting harga')}:{' '}
          <strong>{best.label.replace('Mereka turun, ', '').replace('They cut, ', '')}</strong> (
          {t(`${pct(best.ourShare, 0)} of buyers still pick us`, `${pct(best.ourShare, 0)} pembeli tetap milih kita`)}).
        </div>
        <h3 className="h2" style={{ fontSize: 15 }}>
          {t('By region (current situation)', 'Per wilayah (kondisi sekarang)')}
        </h3>
        <div className="chips">
          {scen[0].regions
            .sort((a, b) => b.ourShare - a.ourShare)
            .map((r) => (
              <span key={r.regionId} className="chip" style={{ cursor: 'default', borderColor: r.ourShare >= 0.5 ? VERSION_COLOR[winner.id] : '#E7E0D6' }}>
                {r.name}: {t('us', 'kita')} {pct(r.ourShare, 0)}
              </span>
            ))}
        </div>
      </section>
    </div>
  );
}

/* ---------------- Viral & Launch ---------------- */
function ViralTab({ personas, assignments, buyRate }: { personas: Persona[]; assignments: Map<number, Assignment>; buyRate: number }) {
  const { t, lang } = useT();
  const [views, setViews] = useState(5000);
  const [infl, setInfl] = useState<'none' | 'nano' | 'micro'>('nano');
  const sim = useMemo(() => viralSim(personas, assignments, { buyRate, adViewsPerDay: views, influencer: infl, days: 30 }), [personas, assignments, buyRate, views, infl, lang]);
  const series = [
    { name: t('Total sold (cumulative)', 'Total terjual (kumulatif)'), color: '#1C1917', values: sim.daily.map((d) => d.cum) },
    { name: t('Per day from friend referrals', 'Per hari dari rekomendasi teman'), color: '#B45309', values: sim.daily.map((d) => d.wom), axis: 'right' as const },
    { name: t('Per day from ads', 'Per hari dari iklan'), color: '#93A5D9', values: sim.daily.map((d) => d.ads + d.influencer), axis: 'right' as const, dashed: true },
  ];
  return (
    <div className="row">
      <section className="card" style={{ flex: '1 1 300px', minWidth: 0 }}>
        <h2 className="h2">{t('Launch plan', 'Rencana peluncuran')}</h2>
        <Num label={t('Ad views per day', 'Tayangan iklan per hari')} value={views} onChange={setViews} step={500} />
        <span className="label">Influencer</span>
        <div className="seg" role="group" aria-label={t('Influencer options', 'Pilihan influencer')}>
          {(
            [
              ['none', t('None', 'Tanpa')],
              ['nano', 'Nano'],
              ['micro', t('Micro', 'Mikro')],
            ] as const
          ).map(([k, l]) => (
            <button key={k} className={infl === k ? 'on' : ''} onClick={() => setInfl(k)}>
              {l}
            </button>
          ))}
        </div>
        <h3 className="h2" style={{ fontSize: 15, marginTop: 6 }}>
          {t('Likely promoters', 'Calon promotor')}
        </h3>
        {sim.promoters.map((p) => (
          <div key={p.segment} className="rrow">
            <span>{p.segment}</span>
          </div>
        ))}
        <p className="small" style={{ lineHeight: 1.45 }}>
          {t('Segments most likely to recommend to friends. Give them a referral code.', 'Segmen yang paling mungkin merekomendasikan ke teman. Kasih mereka kode referal.')}
        </p>
      </section>
      <section className="card" style={{ flex: '2 1 520px', minWidth: 0 }}>
        <div className="kpis">
          <Kpi k={t('Sold in 30 days', 'Terjual 30 hari')} v={`±${num(Math.round(sim.total))}`} hi />
          <Kpi k={t('From friend referrals', 'Dari rekomendasi teman')} v={pct(sim.womShare, 0)} />
          <Kpi
            k={t('Viral factor (K)', 'Faktor viral (K)')}
            v={num(sim.kFactor, 2)}
            sub={sim.kFactor >= 1 ? t('can spread on its own', 'bisa menyebar sendiri') : t('still needs ads', 'masih butuh iklan')}
          />
        </div>
        <LineChart
          ariaLabel={t('30-day sales projection', 'Proyeksi penjualan 30 hari')}
          xLabels={sim.daily.map((d) => `${t('D', 'H')}${d.day}`)}
          series={series}
          formatLeft={(v) => num(Math.round(v))}
          formatRight={(v) => v.toFixed(0)}
        />
        <Legend series={series} />
        <div className="weeks">
          {sim.weeks.map((w, i) => (
            <div key={i}>
              <span>
                {t('Week', 'Minggu')} {i + 1}
              </span>
              <strong>±{num(Math.round(w))}</strong>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ---------------- Regional ---------------- */
function RegionTab({ stats, winner }: { stats: Stats; winner: ContentVersion }) {
  const { t } = useT();
  const fills: Record<string, string> = {};
  stats.regions.forEach((r) => {
    fills[r.regionId] = r.winner === 'seri' ? '#D6D3D1' : r.winnerShare >= 0.6 ? VERSION_COLOR[r.winner] : VERSION_LIGHT[r.winner];
  });
  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="row">
        <section className="card" style={{ flex: '3 1 520px', minWidth: 0, alignSelf: 'flex-start' }}>
          <h2 className="h2">{t('Winning version by region', 'Versi pemenang per wilayah')}</h2>
          <IndonesiaMap fills={fills} ariaLabel={t('Map of the winning version by region', 'Peta versi pemenang per wilayah')} />
        </section>
        <section className="card" style={{ flex: '2 1 360px', minWidth: 0 }}>
          <h2 className="h2">{t('Purchase rate by region', 'Tingkat beli per wilayah')}</h2>
          <table className="tbl">
            <thead>
              <tr>
                <th>{t('Region', 'Wilayah')}</th>
                {stats.versions.map((v) => (
                  <th key={v.id} style={{ color: VERSION_INK[v.id] }}>
                    {v.id}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stats.regions.map((r) => (
                <tr key={r.regionId}>
                  <td>{regionName({ id: r.regionId, name: r.regionName })}</td>
                  {r.total < 25 ? (
                    <td colSpan={r.versions.length} className="small">
                      {t(`small sample (${r.total} shoppers), raise the panel size`, `sampel kecil (${r.total} warga), naikkan jumlah warga`)}
                    </td>
                  ) : (
                    r.versions.map((v) => (
                      <td key={v.id} style={{ fontWeight: r.winner === v.id ? 800 : 400 }}>
                        {pct(r.total ? v.bought / r.total : 0)}
                      </td>
                    ))
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      <section className="card">
        <h2 className="h2">{t('One product, a different pitch per region', 'Satu produk, beda cara jualan per daerah')}</h2>
        <div className="region-cards">
          {stats.regions.map((r) => {
            const rc = regionalCaption(winner.caption, r.regionId, winner.price);
            return (
              <div key={r.regionId} className="region-card">
                <span className="tag">{regionName({ id: r.regionId, name: r.regionName })}</span>
                <p>&ldquo;{rc.caption}&rdquo;</p>
                <span className="small">{rc.tip}</span>
              </div>
            );
          })}
        </div>
        <p className="small">
          {t(
            'Suggestions come from purchasing power, internet access, and per-region test results, not assumptions about ethnicity or culture. AI mode can rewrite them in local style.',
            'Saran dibuat dari data daya beli, akses internet, dan hasil uji per wilayah, bukan anggapan soal suku atau budaya. Mode AI bisa menulis ulang dengan gaya bahasa lokal.'
          )}
        </p>
      </section>
    </div>
  );
}

/* ---------------- Crisis ---------------- */
function CrisisTab({ clusters, winner, moments, calib }: { clusters: Cluster[]; winner: ContentVersion; moments: string[]; calib: number }) {
  const { t, lang } = useT();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const list = useMemo(() => crisisScenarios(clusters, winner, moments, calib), [clusters, winner, moments, calib, lang]);
  return (
    <section className="card">
      <h2 className="h2">{t('If something goes wrong, how bad is it?', 'Kalau ada masalah, seberapa parah?')}</h2>
      <div className="crisis">
        {list.map((c, i) => (
          <div key={c.label} className={`crisis-row ${i === 0 ? 'base' : ''}`}>
            <div className="stack" style={{ gap: 2, flex: '1 1 200px' }}>
              <strong>{c.label}</strong>
              {c.fix && (
                <span className="small">
                  {t('Mitigation', 'Antisipasi')}: {c.fix}
                </span>
              )}
            </div>
            <div style={{ flex: '0 0 120px', textAlign: 'right' }}>
              <strong style={{ fontSize: 20 }}>{pct(c.buyRate)}</strong>
              <div className="small">{t('purchase rate', 'tingkat beli')}</div>
            </div>
            <div style={{ flex: '0 0 130px', textAlign: 'right' }}>
              {i === 0 ? (
                <span className="small">{t('baseline', 'patokan')}</span>
              ) : (
                <>
                  <strong style={{ color: c.change < 0 ? '#B91C1C' : '#15803D' }}>{(c.change * 100).toFixed(0)}%</strong>
                  <div className="small">
                    {t('hit hardest', 'paling kena')}: {c.worst.name}
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Trend Radar ---------------- */
function TrendTab({ clusters, winner, moments, calib }: { clusters: Cluster[]; winner: ContentVersion; moments: string[]; calib: number }) {
  const { t, lang } = useT();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const events = useMemo(() => trendCalendar(), [lang]);
  const now = useMemo(() => simulateMarket(clusters, [{ id: 'ours', label: 'ours', version: winner, price: winner.price }], moments, calib).buy.ours, [clusters, winner, moments, calib]);
  return (
    <div className="stack" style={{ gap: 16 }}>
      <section className="card">
        <h2 className="h2">{t('Moments in the next 3 months', 'Momen 3 bulan ke depan')}</h2>
        <div className="trend">
          {events.map((e) => {
            // Simulasi musiman: momen yang aktif pada tanggal itu, dibandingkan dengan kondisi sekarang.
            const then = simulateMarket(clusters, [{ id: 'ours', label: 'ours', version: winner, price: winner.price }], detectMoments(e.date), calib).buy.ours;
            return (
              <div key={e.id} className={`trend-row phase-${e.phase.replace(/\s/g, '-')}`}>
                <div className="trend-date">
                  <strong>{e.date.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short' })}</strong>
                  <span>{e.days <= 0 ? t('now', 'sekarang') : t(`in ${e.days} days`, `${e.days} hari lagi`)}</span>
                </div>
                <div className="stack" style={{ gap: 2, flex: 1 }}>
                  <strong>
                    {e.label}
                    {e.approx ? t(' (estimated)', ' (perkiraan)') : ''}
                  </strong>
                  <span className="small">{e.categories}</span>
                </div>
                <span className="phase">{e.phaseLabel}</span>
                <span className="small" style={{ width: 150, textAlign: 'right' }}>
                  {t('purchase intent', 'minat beli')} {then >= now ? '+' : ''}
                  {(((then - now) / Math.max(1e-9, now)) * 100).toFixed(0)}% {t('vs now', 'vs sekarang')}
                </span>
              </div>
            );
          })}
        </div>
        <p className="small">
          {t(
            'Phases: far off → rising (3 weeks) → almost peak (1 week) → peak. Ramadan and Eid dates are estimates.',
            'Fase: masih jauh → mulai naik (3 minggu) → menjelang puncak (1 minggu) → puncak. Tanggal Ramadan dan Lebaran masih perkiraan.'
          )}
        </p>
      </section>
    </div>
  );
}

export const _regions = REGIONS;
