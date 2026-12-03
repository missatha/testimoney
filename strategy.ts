/**
 * Modul Strategy Lab: harga, kompetitor, viral & peluncuran, krisis, regional, autopilot, trend radar.
 * Semua angka adalah INDIKATOR SIMULASI, bukan prediksi penjualan nyata.
 */
import { getLang, tr } from './lang';
import { regionName } from './labels';
import { REGIONS, regionById } from './data';
import { simulateMarket, type Offer } from './engine';
import type { Assignment, Cluster, ClusterResult, ContentVersion, Persona } from './types';

/* ---------- Dynamic Pricing ---------- */
export interface CostInput {
  cost: number; // HPP per unit
  feePct: number; // potongan marketplace (0–1)
  promoCost: number; // biaya promo per unit terjual
  fixedCost: number; // biaya tetap kampanye (iklan, foto, dll)
  discount: number; // 0–0.5
  bundle: boolean;
}

export interface PricePoint {
  price: number;
  buyRate: number;
  unitsPer1000: number;
  marginPerUnit: number;
  profitPer1000: number;
}

export function pricingSweep(clusters: Cluster[], v: ContentVersion, moments: string[], calib: number, c: CostInput, min = 15000, max = 100000, step = 2500) {
  const points: PricePoint[] = [];
  const unitsPerOrder = c.bundle ? 1.7 : 1;
  for (let price = min; price <= max; price += step) {
    const offer: Offer = { id: 'ours', label: tr('Us', 'Kita'), version: v, price, discount: c.discount, bundle: c.bundle, refPrice: v.price };
    const r = simulateMarket(clusters, [offer], moments, calib);
    const buyRate = r.buy.ours;
    const sellPrice = price * (1 - c.discount) * (c.bundle ? 0.9 : 1);
    const marginPerUnit = sellPrice * (1 - c.feePct) - c.cost - c.promoCost;
    const unitsPer1000 = buyRate * 1000 * unitsPerOrder;
    points.push({ price, buyRate, unitsPer1000, marginPerUnit, profitPer1000: unitsPer1000 * marginPerUnit });
  }
  const best = points.reduce((a, b) => (b.profitPer1000 > a.profitPer1000 ? b : a));
  const liked = points.reduce((a, b) => (b.unitsPer1000 > a.unitsPer1000 ? b : a));
  const current = points.reduce((a, b) => (Math.abs(b.price - v.price) < Math.abs(a.price - v.price) ? b : a));
  const bepUnits = best.marginPerUnit > 0 ? Math.ceil(c.fixedCost / best.marginPerUnit) : Infinity;
  const bepViews = best.unitsPer1000 > 0 ? Math.ceil((bepUnits / best.unitsPer1000) * 1000) : Infinity;
  return { points, best, liked, current, bepUnits, bepViews };
}

/* ---------- Competitor War ---------- */
export interface Competitor {
  name: string;
  caption: string;
  price: number;
  hasVisual: boolean;
}

export interface WarScenario {
  label: string;
  ourShare: number; // porsi pembeli yang memilih kita (dibanding kompetitor)
  ourBuy: number;
  compBuy: number;
  regions: { regionId: string; name: string; ourShare: number }[];
}

export function competitorWar(
  clusters: Cluster[],
  ours: ContentVersion,
  comp: Competitor,
  moments: string[],
  calib: number,
  opts: { compDrop: number; ourDiscount: number },
): WarScenario[] {
  const compVersion: ContentVersion = { id: 'A', kind: 'photo', caption: comp.caption, price: comp.price, image: comp.hasVisual ? 'omitted' : undefined };
  const run = (label: string, compPrice: number, our: Partial<Offer>): WarScenario => {
    const offers: Offer[] = [
      { id: 'ours', label: tr('Us', 'Kita'), version: ours, price: ours.price, ...our },
      { id: 'comp', label: comp.name, version: compVersion, price: compPrice },
    ];
    const r = simulateMarket(clusters, offers, moments, calib);
    const share = (b: Record<string, number>) => b.ours / Math.max(1e-9, b.ours + b.comp);
    return {
      label,
      ourShare: share(r.buy),
      ourBuy: r.buy.ours,
      compBuy: r.buy.comp,
      regions: Object.entries(r.byRegion).map(([id, x]) => ({ regionId: id, name: regionName(regionById(id)), ourShare: share(x.buy) })),
    };
  };
  const dropped = Math.round(comp.price * (1 - opts.compDrop));
  return [
    run(tr('Current situation', 'Kondisi sekarang'), comp.price, {}),
    run(tr(`Competitor cuts price ${Math.round(opts.compDrop * 100)}%`, `Kompetitor turun harga ${Math.round(opts.compDrop * 100)}%`), dropped, {}),
    run(tr(`They cut, we discount ${Math.round(opts.ourDiscount * 100)}%`, `Mereka turun, kita diskon ${Math.round(opts.ourDiscount * 100)}%`), dropped, { discount: opts.ourDiscount }),
    run(tr('They cut, we bundle buy-2', 'Mereka turun, kita bundling beli 2'), dropped, { bundle: true }),
  ];
}

/* ---------- Viral, word of mouth & peluncuran ---------- */
const PROMOTE: Record<string, number> = { '18-24': 0.35, '25-34': 0.3, '35-44': 0.2, '45+': 0.12 };

export interface ViralInput {
  buyRate: number; // tingkat beli dari iklan
  adViewsPerDay: number;
  influencer: 'none' | 'nano' | 'micro';
  days: number;
}

export function viralSim(personas: Persona[], assignments: Map<number, Assignment>, input: ViralInput) {
  const buyers = personas.filter((p) => assignments.get(p.id)?.bought);
  const promoteRate = buyers.length ? buyers.reduce((a, p) => a + (PROMOTE[p.ageBand] ?? 0.2), 0) / buyers.length : 0.2;
  const contactsPerDay = 4; // kontak yang dijangkau satu promotor per hari, selama 3 hari
  const womConv = Math.min(0.5, input.buyRate * 1.8); // rekomendasi teman lebih dipercaya
  const infl = { none: [], nano: [3000, 3000, 2000], micro: [15000, 8000, 3000] }[input.influencer];
  const inflConv = input.buyRate * 1.3;
  const promotersByDay: number[] = [];
  const daily: { day: number; ads: number; wom: number; influencer: number; cum: number }[] = [];
  let cum = 0;
  for (let d = 0; d < input.days; d++) {
    const ads = input.adViewsPerDay * input.buyRate;
    const inf = (infl[d] ?? 0) * inflConv;
    // promotor aktif = pembeli 1–3 hari lalu yang mau merekomendasikan
    const active = [1, 2, 3].reduce((a, lag) => a + (promotersByDay[d - lag] ?? 0), 0);
    const wom = active * contactsPerDay * womConv;
    const newBuyers = ads + inf + wom;
    promotersByDay[d] = newBuyers * promoteRate;
    cum += newBuyers;
    daily.push({ day: d + 1, ads, wom, influencer: inf, cum });
  }
  const totalWom = daily.reduce((a, x) => a + x.wom, 0);
  const kFactor = promoteRate * contactsPerDay * 3 * womConv;
  const weeks = [0, 1, 2, 3].map((w) => daily.slice(w * 7, w * 7 + 7).reduce((a, x) => a + x.ads + x.wom + x.influencer, 0));

  // Segmen promotor: pembeli × peluang merekomendasikan, per wilayah dan usia.
  const seg: Record<string, number> = {};
  buyers.forEach((p) => {
    const k = `${regionName(regionById(p.regionId))} · ${p.ageBand}`;
    seg[k] = (seg[k] ?? 0) + (PROMOTE[p.ageBand] ?? 0.2);
  });
  const promoters = Object.entries(seg)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([k, v]) => ({ segment: k, score: v }));
  return { daily, kFactor, womShare: cum ? totalWom / cum : 0, weeks, promoters, total: cum };
}

/* ---------- Crisis ---------- */
export function crisisScenarios(clusters: Cluster[], v: ContentVersion, moments: string[], calib: number) {
  const base: Offer = { id: 'ours', label: tr('Us', 'Kita'), version: v, price: v.price };
  const list: { label: string; offer: Offer; fix: string }[] = [
    { label: tr('Normal', 'Normal'), offer: base, fix: '' },
    {
      label: tr('Price up 15%', 'Harga naik 15%'),
      offer: { ...base, price: Math.round(v.price * 1.15) },
      fix: tr('Raise it gradually with a small bonus, or offer a smaller size.', 'Naikkan bertahap dan beri bonus kecil, atau tawarkan ukuran lebih kecil.'),
    },
    {
      label: tr('Bad review goes viral', 'Ulasan buruk viral'),
      offer: { ...base, appeal: -0.35 },
      fix: tr('Reply quickly and openly, show recent positive reviews, offer a money-back guarantee.', 'Balas cepat dan terbuka, tampilkan ulasan positif terbaru, beri garansi uang kembali.'),
    },
    {
      label: tr('Out of stock / late shipping', 'Stok habis / kirim telat'),
      offer: { ...base, appeal: -0.25 },
      fix: tr('Open pre-orders with a clear ship date and compensate shipping.', 'Buka pre-order dengan tanggal kirim jelas, kasih kompensasi ongkir.'),
    },
    {
      label: tr('Shipping outside Java goes up', 'Ongkir ke luar Jawa naik'),
      offer: { ...base, outsideJavaPenalty: 0.3 },
      fix: tr('Subsidize shipping outside Java or stock at a regional marketplace warehouse.', 'Subsidi ongkir untuk luar Jawa atau titip ke gudang marketplace regional.'),
    },
  ];
  const results = list.map((x) => ({ ...x, r: simulateMarket(clusters, [x.offer], moments, calib) }));
  const b = results[0].r;
  return results.map(({ label, fix, r }) => {
    let worst = { name: '-', drop: 0 };
    Object.entries(r.byRegion).forEach(([id, reg]) => {
      const before = b.byRegion[id]?.buy.ours ?? 0;
      const drop = before ? 1 - reg.buy.ours / before : 0;
      if (drop > worst.drop) worst = { name: regionName(regionById(id)), drop };
    });
    return { label, fix, buyRate: r.buy.ours, change: b.buy.ours ? r.buy.ours / b.buy.ours - 1 : 0, worst };
  });
}

/* ---------- Regional intelligence ---------- */
export function regionalCaption(caption: string, regionId: string, price: number): { city: string; caption: string; tip: string } {
  const r = regionById(regionId);
  const city = r.provinces.slice().sort((a, b) => b.population - a.population)[0].cities[0];
  const ratio = price / (r.spendingPerCapita / 30);
  const base = caption.trim().replace(/[.!]?$/, '.');
  if (regionId === 'jawa')
    return {
      city,
      caption: `${base} ${tr('Order before 3 pm, arrives tomorrow.', 'Pesan sebelum jam 3, sampai besok.')}`,
      tip: tr('Busiest market: highlight fast shipping and promos.', 'Pasar paling ramai: tonjolkan kecepatan kirim dan promo.'),
    };
  if (r.internetRate < 0.5)
    return {
      city,
      caption: `${base} ${tr(`Ships to ${city}, packed to survive long trips.`, `Bisa kirim ke ${city}, dikemas aman tahan perjalanan jauh.`)}`,
      tip: tr('Online shopping access is more limited: reassure on delivery and durability.', 'Akses belanja online lebih terbatas: yakinkan soal pengiriman dan ketahanan produk.'),
    };
  if (ratio > 0.55)
    return {
      city,
      caption: `${base} ${tr('Try our budget size first.', 'Ada ukuran hemat buat coba dulu.')}`,
      tip: tr('The price feels heavier here: offer a smaller size or a bundle.', 'Harga terasa lebih berat di sini: tawarkan ukuran kecil atau bundling.'),
    };
  return {
    city,
    caption: `${base} ${tr(`Ships to ${city} in 2–4 days, shipping subsidized.`, `Kirim ke ${city} 2–4 hari, ongkir dibantu.`)}`,
    tip: tr('Shipping cost and time matter: state the estimate and shipping subsidy.', 'Ongkir dan lama kirim jadi pertimbangan: sebutkan estimasi dan subsidi ongkir.'),
  };
}

/* ---------- Autopilot (PMF finder, kanal, anggaran, ekspansi) ---------- */
/** Asumsi kanal per usia. Ini asumsi kerja, bukan data. */
const CHANNEL: Record<string, string> = {
  '18-24': 'TikTok Shop + konten video pendek',
  '25-34': 'Shopee/Tokopedia + Instagram Reels',
  '35-44': 'Shopee + WhatsApp grup/Status',
  '45+': 'WhatsApp + Facebook Marketplace',
};
const CHANNEL_EN: Record<string, string> = {
  '18-24': 'TikTok Shop + short-form video',
  '25-34': 'Shopee/Tokopedia + Instagram Reels',
  '35-44': 'Shopee + WhatsApp groups/Status',
  '45+': 'WhatsApp + Facebook Marketplace',
};

export function autopilot(args: {
  personas: Persona[];
  assignments: Map<number, Assignment>;
  clusters: Cluster[];
  winner: ContentVersion;
  bestPrice: number;
  marginPerUnit: number;
  budget: number;
  cpm: number; // biaya per 1.000 tayangan iklan (asumsi)
}) {
  const { personas, assignments, clusters, winner, bestPrice, marginPerUnit, budget, cpm } = args;
  const segs = clusters
    .map((c) => {
      const members = personas.filter((p) => p.clusterId === c.id);
      const buyers = members.filter((p) => assignments.get(p.id)?.bought).length;
      return { id: c.id, label: `${regionName({ id: c.regionId, name: c.regionName })} · ${c.ageBand}`, regionId: c.regionId, ageBand: c.ageBand, size: members.length, rate: members.length ? buyers / members.length : 0 };
    })
    .filter((s) => s.size >= 20)
    .sort((a, b) => b.rate * Math.sqrt(b.size) - a.rate * Math.sqrt(a.size));
  const top = segs.slice(0, 5);

  const regionRate: Record<string, { buyers: number; n: number }> = {};
  personas.forEach((p) => {
    const x = (regionRate[p.regionId] ??= { buyers: 0, n: 0 });
    x.n++;
    if (assignments.get(p.id)?.bought) x.buyers++;
  });
  const regions = Object.entries(regionRate).map(([id, x]) => ({ id, name: regionName(regionById(id)), rate: x.n ? x.buyers / x.n : 0, share: x.n / personas.length }));
  const weight = regions.map((r) => Math.max(0, r.rate * Math.max(1, marginPerUnit)) * Math.sqrt(r.share));
  const wsum = weight.reduce((a, b) => a + b, 0) || 1;
  const allocation = regions
    .map((r, i) => {
      const amount = Math.round((budget * weight[i]) / wsum / 1000) * 1000;
      const orders = (amount / cpm) * 1000 * r.rate;
      return { ...r, amount, orders, profit: orders * marginPerUnit };
    })
    .filter((r) => r.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const ageCount: Record<string, number> = {};
  personas.forEach((p) => assignments.get(p.id)?.bought && (ageCount[p.ageBand] = (ageCount[p.ageBand] ?? 0) + 1));
  const mainAge = Object.entries(ageCount).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '25-34';
  const expansion = regions
    .filter((r) => r.share < 0.12)
    .sort((a, b) => b.rate - a.rate)
    .slice(0, 2);

  return {
    targets: top,
    price: bestPrice,
    caption: winner.caption,
    channel: getLang() === 'en' ? CHANNEL_EN[mainAge] : CHANNEL[mainAge],
    mainAge,
    allocation,
    expansion,
    totalOrders: allocation.reduce((a, r) => a + r.orders, 0),
    totalProfit: allocation.reduce((a, r) => a + r.profit, 0),
  };
}

/* ---------- Trend Radar (kalender momen) ---------- */
export interface TrendEvent {
  id: string;
  label: string;
  date: Date;
  approx?: boolean;
  categories: string;
  momentId?: string;
}

export function trendCalendar(today = new Date()): (TrendEvent & { days: number; phase: string; phaseLabel: string })[] {
  const y = today.getFullYear();
  const ev: TrendEvent[] = [];
  for (const yr of [y, y + 1]) {
    ev.push(
      { id: `1212-${yr}`, label: 'Harbolnas 12.12', date: new Date(yr, 11, 12), categories: tr('All categories, especially promos', 'Semua kategori, terutama promo'), momentId: 'harbolnas' },
      { id: `natal-${yr}`, label: tr('Christmas', 'Natal'), date: new Date(yr, 11, 25), categories: tr('Baking supplies, hampers, fashion', 'Bahan kue, hampers, fashion'), momentId: 'natal' },
      { id: `ny-${yr}`, label: tr('New Year', 'Tahun baru'), date: new Date(yr + 1, 0, 1), categories: tr('Party food, BBQ, snacks', 'Makanan pesta, BBQ, snack') },
    );
    for (let m = 0; m < 12; m++) ev.push({ id: `gaji-${yr}-${m}`, label: tr('Payday', 'Gajian'), date: new Date(yr, m, 25), categories: tr('All categories', 'Semua kategori'), momentId: 'gajian' });
  }
  ev.push(
    { id: 'imlek-2027', label: tr('Chinese New Year', 'Imlek'), date: new Date(2027, 1, 6), categories: tr('Cakes, hampers, red decorations', 'Kue, hampers, dekorasi merah') },
    { id: 'ramadan-2027', label: tr('Ramadan begins', 'Awal Ramadan'), date: new Date(2027, 1, 8), approx: true, categories: tr('Iftar snacks, syrup, dates, Muslim fashion', 'Takjil, sirup, kurma, fashion muslim') },
    { id: 'lebaran-2027', label: tr('Eid al-Fitr', 'Lebaran'), date: new Date(2027, 2, 10), approx: true, categories: tr('Cookies, hampers, Eid clothes', 'Kue kering, hampers, baju lebaran') },
  );
  const DAY = 86400000;
  return ev
    .map((e) => {
      const days = Math.round((e.date.getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / DAY);
      const phase = days < -3 ? 'lewat' : days <= 0 ? 'puncak' : days <= 7 ? 'menjelang puncak' : days <= 21 ? 'mulai naik' : 'masih jauh';
      const phaseLabel = (
        { lewat: tr('passed', 'lewat'), puncak: tr('peak', 'puncak'), 'menjelang puncak': tr('almost peak', 'menjelang puncak'), 'mulai naik': tr('rising', 'mulai naik'), 'masih jauh': tr('far off', 'masih jauh') } as Record<string, string>
      )[phase];
      return { ...e, days, phase, phaseLabel };
    })
    .filter((e) => e.days >= -3 && e.days <= 110)
    .sort((a, b) => a.days - b.days)
    .filter((e, i, arr) => !e.id.startsWith('gaji-') || arr.findIndex((x) => x.id.startsWith('gaji-')) === i);
}

/* ---------- Review generator ---------- */
export function predictReviews(results: ClusterResult[], personas: Persona[], assignments: Map<number, Assignment>) {
  const byId = new Map(personas.map((p) => [p.id, p]));
  const all = results.flatMap((r) => r.comments).map((c) => ({ c, p: byId.get(c.personaId), a: assignments.get(c.personaId) }));
  const fmt = (x: (typeof all)[number]) => ({ text: x.c.text, who: x.p ? `${x.p.name}, ${x.p.age} · ${x.p.city}` : '' });
  const uniq = (arr: typeof all) => arr.filter((x, i) => arr.findIndex((y) => y.c.text === x.c.text) === i);
  return {
    praise: uniq(all.filter((x) => x.c.choice !== 'skip')).slice(0, 3).map(fmt),
    objections: uniq(all.filter((x) => x.c.choice === 'skip')).slice(0, 3).map(fmt),
  };
}

export const regionNames = () => Object.fromEntries(REGIONS.map((r) => [r.id, regionName(r)]));
