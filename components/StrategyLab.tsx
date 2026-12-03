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
import type { Assignment, Cluster, ContentVersion, Persona, Stats } from '@/lib/types';
import { VERSION_COLOR, VERSION_INK, VERSION_LIGHT, pct } from '@/lib/ui';
import IndonesiaMap from './IndonesiaMap';
import LineChart, { Legend } from './LineChart';

type Tab = 'trend' | 'price' | 'war' | 'viral' | 'region' | 'crisis' | 'auto';
const TABS: { id: Tab; label: string }[] = [
  { id: 'auto', label: 'Autopilot' },
  { id: 'price', label: 'Dynamic Pricing' },
  { id: 'war', label: 'Competitor War' },
  { id: 'viral', label: 'Viral & Launch' },
  { id: 'region', label: 'Regional' },
  { id: 'crisis', label: 'Crisis' },
  { id: 'trend', label: 'Trend Radar' },
];

interface Props {
  stats: Stats;
  versions: ContentVersion[];
  clusters: Cluster[];
  personas: Persona[];
  assignments: Map<number, Assignment>;
  moments: string[];
  onBack: () => void;
}

const rp = (n: number) => formatRupiah(n);
const rpk = (n: number) => (Math.abs(n) >= 1000 ? `${Math.round(n / 1000)} rb` : `${Math.round(n)}`);

export default function StrategyLab({ stats, versions, clusters, personas, assignments, moments, onBack }: Props) {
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
          <button className="btn ghost sm" onClick={onBack} aria-label="Kembali ke hasil" style={{ width: 44, padding: 0 }}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M11 6l-6 6 6 6" />
            </svg>
          </button>
          <div>
            <span className="eyebrow" style={{ marginBottom: 2 }}>
              Strategy Lab
            </span>
            <h1 className="h1" style={{ fontSize: 28 }}>
              Dari hasil uji ke keputusan jualan
            </h1>
          </div>
        </div>
        <span className="small" style={{ maxWidth: 360 }}>
          Dihitung ulang dari Versi {stats.winner} dan {stats.total.toLocaleString('id-ID')} warga. Semua angka = indikator simulasi, bukan
          jaminan penjualan.
        </span>
      </div>

      <div className="lab-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={`stab ${tab === t.id ? 'on' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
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
      {tab === 'region' && <RegionTab stats={stats} winner={winner} />}
      {tab === 'crisis' && <CrisisTab clusters={clusters} winner={winner} moments={moments} calib={calib} />}
      {tab === 'trend' && <TrendTab clusters={clusters} winner={winner} moments={moments} calib={calib} />}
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
  const [budget, setBudget] = useState(1000000);
  const [cpm, setCpm] = useState(15000);
  const ap = useMemo(() => autopilot({ ...props, budget, cpm }), [props, budget, cpm]);
  const loseRegions = props.stats.regions.filter((r) => r.winner !== props.stats.winner && r.winner !== 'seri').map((r) => r.regionName);
  return (
    <div className="stack" style={{ gap: 16 }}>
      <section className="card dark" style={{ gap: 14 }}>
        <span className="small" style={{ color: '#D6D3D1', fontWeight: 700 }}>
          KEPUTUSAN YANG DISARANKAN
        </span>
        <div className="auto-grid">
          <Decision k="Jual ke" v={ap.targets.slice(0, 2).map((t) => t.label).join(' dan ') || '-'} />
          <Decision k="Harga" v={rp(ap.price)} />
          <Decision k="Konten" v={`Versi ${props.winner.id}: "${ap.caption.slice(0, 60)}${ap.caption.length > 60 ? '…' : ''}"`} />
          <Decision k="Kanal" v={ap.channel} note="asumsi kerja per usia" />
        </div>
      </section>

      <div className="row">
        <section className="card" style={{ flex: '2 1 460px', minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <h2 className="h2">Alokasi anggaran iklan</h2>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Num label="Budget" value={budget} onChange={setBudget} step={100000} />
              <Num label="Biaya / 1.000 tayangan" value={cpm} onChange={setCpm} step={1000} />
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
                ±{Math.round(r.orders)} order
              </span>
            </div>
          ))}
          <p className="small">
            Perkiraan total ±{Math.round(ap.totalOrders)} order, untung kotor ±{rp(ap.totalProfit)}. Biaya per tayangan adalah asumsi, ganti sesuai
            data iklanmu.
          </p>
        </section>
        <section className="card" style={{ flex: '1 1 320px', minWidth: 0 }}>
          <h2 className="h2">Segmen paling cocok (PMF finder)</h2>
          {ap.targets.map((t, i) => (
            <div key={t.id} className="rrow">
              <span>
                {i + 1}. {t.label}
              </span>
              <strong>{pct(t.rate)} beli</strong>
            </div>
          ))}
          <h2 className="h2" style={{ marginTop: 8 }}>
            Peluang ekspansi
          </h2>
          {ap.expansion.length ? (
            ap.expansion.map((r) => (
              <p key={r.id} className="small" style={{ fontSize: 14, lineHeight: 1.45 }}>
                <strong>{r.name}</strong>: pasarnya kecil di panel, tapi tingkat belinya {pct(r.rate)}. Layak dites dengan budget kecil.
              </p>
            ))
          ) : (
            <p className="small">Belum ada wilayah kecil yang menonjol.</p>
          )}
        </section>
      </div>

      <section className="card">
        <h2 className="h2">Eksperimen berikutnya</h2>
        <ol className="critic-notes">
          <li>Uji harga {rp(props.bestPrice)} vs harga sekarang {rp(props.winner.price)} di iklan sungguhan dengan budget kecil.</li>
          <li>{loseRegions.length ? `Bikin konten khusus untuk ${loseRegions.join(', ')}, lalu tes ulang.` : 'Uji versi video pendek dari konten pemenang.'}</li>
          <li>Catat penjualan 7 hari pertama dan hubungkan ke Testimoney untuk kalibrasi.</li>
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
  const { points, best, liked, current, bepUnits, bepViews } = pricing;
  const series = [
    { name: 'Terjual per 1.000 tayangan', color: '#1E3A8A', values: points.map((p) => p.unitsPer1000) },
    { name: 'Untung per 1.000 tayangan (Rp)', color: '#B45309', values: points.map((p) => p.profitPer1000), axis: 'right' as const },
  ];
  return (
    <div className="row">
      <section className="card" style={{ flex: '1 1 300px', minWidth: 0 }}>
        <h2 className="h2">Biaya kamu</h2>
        <Num label="HPP per unit (Rp)" value={cost.cost} onChange={(v) => setCost({ ...cost, cost: v })} step={500} />
        <Num label="Potongan marketplace (%)" value={Math.round(cost.feePct * 100)} onChange={(v) => setCost({ ...cost, feePct: v / 100 })} step={1} />
        <Num label="Biaya promo per unit (Rp)" value={cost.promoCost} onChange={(v) => setCost({ ...cost, promoCost: v })} step={500} />
        <Num label="Biaya tetap kampanye (Rp)" value={cost.fixedCost} onChange={(v) => setCost({ ...cost, fixedCost: v })} step={50000} />
        <label htmlFor="disc" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
          <span>Diskon</span>
          <span>{Math.round(cost.discount * 100)}%</span>
        </label>
        <input id="disc" className="range" type="range" min={0} max={40} step={5} value={cost.discount * 100} onChange={(e) => setCost({ ...cost, discount: Number(e.target.value) / 100 })} />
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
          <input type="checkbox" checked={cost.bundle} onChange={(e) => setCost({ ...cost, bundle: e.target.checked })} />
          Bundling beli 2 hemat 10%
        </label>
      </section>
      <section className="card" style={{ flex: '2 1 520px', minWidth: 0 }}>
        <div className="kpis">
          <Kpi k="Harga paling untung" v={rp(best.price)} hi />
          <Kpi k="Harga paling disukai" v={rp(liked.price)} />
          <Kpi k="Untung/unit di harga terbaik" v={rp(best.marginPerUnit)} />
          <Kpi k="Balik modal" v={isFinite(bepUnits) ? `${bepUnits} unit` : 'rugi'} sub={isFinite(bepViews) ? `±${bepViews.toLocaleString('id-ID')} tayangan` : undefined} />
        </div>
        <LineChart
          ariaLabel="Kurva penjualan dan untung per harga"
          xLabels={points.map((p) => rpk(p.price))}
          series={series}
          formatLeft={(v) => v.toFixed(0)}
          formatRight={(v) => rpk(v)}
          marker={{ index: points.indexOf(best), label: `Paling untung ${rpk(best.price)}` }}
        />
        <Legend series={series} />
        <p className="small" style={{ lineHeight: 1.45 }}>
          Harga sekarang {rp(current.price)}: ±{current.unitsPer1000.toFixed(1)} terjual dan untung ±{rp(current.profitPer1000)} per 1.000 tayangan.
          Harga yang paling disukai belum tentu paling untung.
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
  const [comp, setComp] = useState<Competitor>({
    name: 'Sambal Toko Sebelah',
    caption: 'Sambal bawang pedas, enak buat lauk sehari-hari.',
    price: Math.round((winner.price * 0.9) / 500) * 500,
    hasVisual: true,
  });
  const [drop, setDrop] = useState(0.1);
  const [disc, setDisc] = useState(0.1);
  const scen = useMemo(() => competitorWar(clusters, winner, comp, moments, calib, { compDrop: drop, ourDiscount: disc }), [clusters, winner, comp, moments, calib, drop, disc]);
  const best = scen.slice(1).reduce((a, b) => (b.ourShare > a.ourShare ? b : a));
  return (
    <div className="row">
      <section className="card" style={{ flex: '1 1 300px', minWidth: 0 }}>
        <h2 className="h2">Produk kompetitor</h2>
        <label className="label" htmlFor="cn">
          Nama
        </label>
        <input id="cn" className="field" value={comp.name} onChange={(e) => setComp({ ...comp, name: e.target.value })} />
        <label className="label" htmlFor="cc">
          Caption mereka
        </label>
        <textarea id="cc" className="field" rows={3} value={comp.caption} onChange={(e) => setComp({ ...comp, caption: e.target.value })} />
        <Num label="Harga mereka (Rp)" value={comp.price} onChange={(v) => setComp({ ...comp, price: v })} step={500} />
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
          <input type="checkbox" checked={comp.hasVisual} onChange={(e) => setComp({ ...comp, hasVisual: e.target.checked })} />
          Mereka pakai foto produk
        </label>
        <label htmlFor="drop" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
          <span>Kalau mereka turun harga</span>
          <span>{Math.round(drop * 100)}%</span>
        </label>
        <input id="drop" className="range" type="range" min={5} max={40} step={5} value={drop * 100} onChange={(e) => setDrop(Number(e.target.value) / 100)} />
        <label htmlFor="ourd" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
          <span>Balasan diskon kita</span>
          <span>{Math.round(disc * 100)}%</span>
        </label>
        <input id="ourd" className="range" type="range" min={0} max={30} step={5} value={disc * 100} onChange={(e) => setDisc(Number(e.target.value) / 100)} />
      </section>
      <section className="card" style={{ flex: '2 1 520px', minWidth: 0 }}>
        <h2 className="h2">Siapa yang dipilih pembeli?</h2>
        {scen.map((s) => (
          <div key={s.label} className="war-row">
            <span className="war-label">{s.label}</span>
            <div className="war-bar" aria-label={`Kita ${pct(s.ourShare, 0)}, kompetitor ${pct(1 - s.ourShare, 0)}`}>
              <div style={{ width: `${s.ourShare * 100}%`, background: VERSION_COLOR[winner.id] }}>
                <span>Kita {pct(s.ourShare, 0)}</span>
              </div>
              <div style={{ width: `${(1 - s.ourShare) * 100}%`, background: '#D6D3D1' }}>
                <span style={{ color: '#1C1917' }}>{pct(1 - s.ourShare, 0)}</span>
              </div>
            </div>
          </div>
        ))}
        <div className="tip" style={{ marginTop: 4 }}>
          Balasan terbaik kalau mereka banting harga: <strong>{best.label.replace('Mereka turun, ', '')}</strong> ({pct(best.ourShare, 0)} pembeli tetap
          milih kita).
        </div>
        <h3 className="h2" style={{ fontSize: 15 }}>
          Per wilayah (kondisi sekarang)
        </h3>
        <div className="chips">
          {scen[0].regions
            .sort((a, b) => b.ourShare - a.ourShare)
            .map((r) => (
              <span key={r.regionId} className="chip" style={{ cursor: 'default', borderColor: r.ourShare >= 0.5 ? VERSION_COLOR[winner.id] : '#E7E0D6' }}>
                {r.name}: kita {pct(r.ourShare, 0)}
              </span>
            ))}
        </div>
      </section>
    </div>
  );
}

/* ---------------- Viral & Launch ---------------- */
function ViralTab({ personas, assignments, buyRate }: { personas: Persona[]; assignments: Map<number, Assignment>; buyRate: number }) {
  const [views, setViews] = useState(5000);
  const [infl, setInfl] = useState<'none' | 'nano' | 'micro'>('nano');
  const sim = useMemo(() => viralSim(personas, assignments, { buyRate, adViewsPerDay: views, influencer: infl, days: 30 }), [personas, assignments, buyRate, views, infl]);
  const series = [
    { name: 'Total terjual (kumulatif)', color: '#1C1917', values: sim.daily.map((d) => d.cum) },
    { name: 'Per hari dari rekomendasi teman', color: '#B45309', values: sim.daily.map((d) => d.wom), axis: 'right' as const },
    { name: 'Per hari dari iklan', color: '#93A5D9', values: sim.daily.map((d) => d.ads + d.influencer), axis: 'right' as const, dashed: true },
  ];
  return (
    <div className="row">
      <section className="card" style={{ flex: '1 1 300px', minWidth: 0 }}>
        <h2 className="h2">Rencana peluncuran</h2>
        <Num label="Tayangan iklan per hari" value={views} onChange={setViews} step={500} />
        <span className="label">Influencer</span>
        <div className="seg" role="group" aria-label="Pilihan influencer">
          {(
            [
              ['none', 'Tanpa'],
              ['nano', 'Nano'],
              ['micro', 'Mikro'],
            ] as const
          ).map(([k, l]) => (
            <button key={k} className={infl === k ? 'on' : ''} onClick={() => setInfl(k)}>
              {l}
            </button>
          ))}
        </div>
        <h3 className="h2" style={{ fontSize: 15, marginTop: 6 }}>
          Calon promotor
        </h3>
        {sim.promoters.map((p) => (
          <div key={p.segment} className="rrow">
            <span>{p.segment}</span>
          </div>
        ))}
        <p className="small" style={{ lineHeight: 1.45 }}>Segmen yang paling mungkin merekomendasikan ke teman. Kasih mereka kode referal.</p>
      </section>
      <section className="card" style={{ flex: '2 1 520px', minWidth: 0 }}>
        <div className="kpis">
          <Kpi k="Terjual 30 hari" v={`±${Math.round(sim.total).toLocaleString('id-ID')}`} hi />
          <Kpi k="Dari rekomendasi teman" v={pct(sim.womShare, 0)} />
          <Kpi k="Faktor viral (K)" v={sim.kFactor.toFixed(2)} sub={sim.kFactor >= 1 ? 'bisa menyebar sendiri' : 'masih butuh iklan'} />
        </div>
        <LineChart
          ariaLabel="Proyeksi penjualan 30 hari"
          xLabels={sim.daily.map((d) => `H${d.day}`)}
          series={series}
          formatLeft={(v) => Math.round(v).toLocaleString('id-ID')}
          formatRight={(v) => v.toFixed(0)}
        />
        <Legend series={series} />
        <div className="weeks">
          {sim.weeks.map((w, i) => (
            <div key={i}>
              <span>Minggu {i + 1}</span>
              <strong>±{Math.round(w).toLocaleString('id-ID')}</strong>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ---------------- Regional ---------------- */
function RegionTab({ stats, winner }: { stats: Stats; winner: ContentVersion }) {
  const fills: Record<string, string> = {};
  stats.regions.forEach((r) => {
    fills[r.regionId] = r.winner === 'seri' ? '#D6D3D1' : r.winnerShare >= 0.6 ? VERSION_COLOR[r.winner] : VERSION_LIGHT[r.winner];
  });
  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="row">
        <section className="card" style={{ flex: '3 1 520px', minWidth: 0, alignSelf: 'flex-start' }}>
          <h2 className="h2">Versi pemenang per wilayah</h2>
          <IndonesiaMap fills={fills} ariaLabel="Peta versi pemenang per wilayah" />
        </section>
        <section className="card" style={{ flex: '2 1 360px', minWidth: 0 }}>
          <h2 className="h2">Tingkat beli per wilayah</h2>
          <table className="tbl">
            <thead>
              <tr>
                <th>Wilayah</th>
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
                  <td>{r.regionName}</td>
                  {r.total < 25 ? (
                    <td colSpan={r.versions.length} className="small">
                      sampel kecil ({r.total} warga), naikkan jumlah warga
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
        <h2 className="h2">Satu produk, beda cara jualan per daerah</h2>
        <div className="region-cards">
          {stats.regions.map((r) => {
            const rc = regionalCaption(winner.caption, r.regionId, winner.price);
            return (
              <div key={r.regionId} className="region-card">
                <span className="tag">{r.regionName}</span>
                <p>&ldquo;{rc.caption}&rdquo;</p>
                <span className="small">{rc.tip}</span>
              </div>
            );
          })}
        </div>
        <p className="small">
          Saran dibuat dari data daya beli, akses internet, dan hasil uji per wilayah, bukan anggapan soal suku atau budaya. Mode AI bisa menulis
          ulang dengan gaya bahasa lokal.
        </p>
      </section>
    </div>
  );
}

/* ---------------- Crisis ---------------- */
function CrisisTab({ clusters, winner, moments, calib }: { clusters: Cluster[]; winner: ContentVersion; moments: string[]; calib: number }) {
  const list = useMemo(() => crisisScenarios(clusters, winner, moments, calib), [clusters, winner, moments, calib]);
  return (
    <section className="card">
      <h2 className="h2">Kalau ada masalah, seberapa parah?</h2>
      <div className="crisis">
        {list.map((c, i) => (
          <div key={c.label} className={`crisis-row ${i === 0 ? 'base' : ''}`}>
            <div className="stack" style={{ gap: 2, flex: '1 1 200px' }}>
              <strong>{c.label}</strong>
              {c.fix && <span className="small">Antisipasi: {c.fix}</span>}
            </div>
            <div style={{ flex: '0 0 120px', textAlign: 'right' }}>
              <strong style={{ fontSize: 20 }}>{pct(c.buyRate)}</strong>
              <div className="small">tingkat beli</div>
            </div>
            <div style={{ flex: '0 0 130px', textAlign: 'right' }}>
              {i === 0 ? (
                <span className="small">patokan</span>
              ) : (
                <>
                  <strong style={{ color: c.change < 0 ? '#B91C1C' : '#15803D' }}>{(c.change * 100).toFixed(0)}%</strong>
                  <div className="small">paling kena: {c.worst.name}</div>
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
  const events = useMemo(() => trendCalendar(), []);
  const now = useMemo(() => simulateMarket(clusters, [{ id: 'ours', label: 'Kita', version: winner, price: winner.price }], moments, calib).buy.ours, [clusters, winner, moments, calib]);
  return (
    <div className="stack" style={{ gap: 16 }}>
      <section className="card">
        <h2 className="h2">Momen 3 bulan ke depan</h2>
        <div className="trend">
          {events.map((e) => {
            // Simulasi musiman: momen yang aktif pada tanggal itu, dibandingkan dengan kondisi sekarang.
            const then = simulateMarket(clusters, [{ id: 'ours', label: 'Kita', version: winner, price: winner.price }], detectMoments(e.date), calib).buy.ours;
            return (
              <div key={e.id} className={`trend-row phase-${e.phase.replace(/\s/g, '-')}`}>
                <div className="trend-date">
                  <strong>{e.date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</strong>
                  <span>{e.days <= 0 ? 'sekarang' : `${e.days} hari lagi`}</span>
                </div>
                <div className="stack" style={{ gap: 2, flex: 1 }}>
                  <strong>
                    {e.label}
                    {e.approx ? ' (perkiraan)' : ''}
                  </strong>
                  <span className="small">{e.categories}</span>
                </div>
                <span className="phase">{e.phase}</span>
                <span className="small" style={{ width: 150, textAlign: 'right' }}>
                  minat beli {then >= now ? '+' : ''}
                  {(((then - now) / Math.max(1e-9, now)) * 100).toFixed(0)}% vs sekarang
                </span>
              </div>
            );
          })}
        </div>
        <p className="small">
          Fase: masih jauh → mulai naik (3 minggu) → menjelang puncak (1 minggu) → puncak. Tanggal Ramadan dan Lebaran masih perkiraan.
        </p>
      </section>
      <section className="card">
        <h2 className="h2">Segera hadir</h2>
        <p className="small" style={{ fontSize: 14, lineHeight: 1.5 }}>
          Deteksi tren dari pencarian (Google Trends) dan percakapan publik per provinsi, lalu dicocokkan otomatis dengan produkmu. Tren yang
          tumbuh konsisten dibedakan dari lonjakan viral sesaat.
        </p>
      </section>
    </div>
  );
}

export const _regions = REGIONS;
