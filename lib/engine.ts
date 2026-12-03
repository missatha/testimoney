/**
 * Mesin perilaku ringan (tanpa AI) untuk Strategy Lab.
 *
 * Sesuai praktik simulasi skala besar: AI dipakai di Arena untuk menilai konten dan memberi alasan,
 * lalu ribuan skenario (harga, kompetitor, krisis) dihitung dengan model pilihan diskrit (softmax)
 * yang dikalibrasi ke hasil Arena. Jadi cepat, murah, dan konsisten dengan hasil uji.
 */
import { activeMoments, utility } from './mock';
import type { Cluster, ContentVersion } from './types';

export interface Offer {
  id: string;
  label: string;
  version: ContentVersion; // konten yang dilihat pembeli
  price: number;
  discount?: number; // 0–0.9
  bundle?: boolean; // beli 2 lebih hemat
  appeal?: number; // penyesuaian daya tarik (mis. ulasan buruk = negatif)
  refPrice?: number; // harga acuan pasar: di atasnya pembeli makin enggan
  outsideJavaPenalty?: number; // mis. ongkir naik
}

export interface MarketShare {
  share: Record<string, number>; // porsi yang memilih tiap penawaran (+ 'skip')
  buy: Record<string, number>; // porsi panel yang membeli tiap penawaran
}

export interface MarketResult extends MarketShare {
  byRegion: Record<string, MarketShare & { total: number }>;
}

const BUNDLE_SAVE = 0.1;

function effectivePrice(o: Offer): number {
  const p = o.price * (1 - (o.discount ?? 0));
  return o.bundle ? p * (1 - BUNDLE_SAVE) : p;
}

function clusterShares(cl: Cluster, offers: Offer[], moments: string[]): MarketShare {
  const ms = activeMoments(moments);
  const delay = ms.reduce((a, m) => a + m.delay, 0);
  const promoPull = ms.reduce((a, m) => a + m.promoPull, 0);
  const items = offers.map((o) => {
    const ep = effectivePrice(o);
    const { u, priceIndex } = utility({ ...o.version, price: ep }, cl, ms);
    let adj = u + (o.appeal ?? 0);
    // Elastisitas terhadap harga acuan: naik di atas acuan cepat menurunkan minat, turun di bawahnya menaikkan sedikit.
    if (o.refPrice) {
      const r = Math.log(ep / o.refPrice);
      adj -= r > 0 ? r * (1.1 + cl.incomeMix.rendah) : r * 0.45;
    }
    if (o.discount) adj += 0.15 * Math.min(1, o.discount * 4) + promoPull * 0.2;
    if (o.bundle) adj += 0.05 + cl.incomeMix.rendah * 0.08;
    if (cl.regionId !== 'jawa') adj -= o.outsideJavaPenalty ?? 0;
    return { o, u: adj, priceIndex };
  });
  const skipU = 1.0 - cl.internetRate * 0.3 + delay;
  const exps = items.map((x) => Math.exp(x.u * 2.2));
  const expSkip = Math.exp(skipU * 2.2);
  const sum = exps.reduce((a, b) => a + b, 0) + expSkip;
  const share: Record<string, number> = { skip: expSkip / sum };
  const buy: Record<string, number> = {};
  items.forEach((x, i) => {
    share[x.o.id] = exps[i] / sum;
    const conv = Math.min(0.35, Math.max(0.02, 0.1 + 0.12 * (x.u - 0.8) - x.priceIndex * 0.03 - delay * 0.08));
    buy[x.o.id] = share[x.o.id] * conv;
  });
  return { share, buy };
}

/** Simulasi pasar untuk satu set penawaran, dibobot sesuai ukuran kluster panel. */
export function simulateMarket(clusters: Cluster[], offers: Offer[], moments: string[], calib = 1): MarketResult {
  const total = clusters.reduce((a, c) => a + c.count, 0) || 1;
  const keys = [...offers.map((o) => o.id), 'skip'];
  const zero = () => Object.fromEntries(keys.map((k) => [k, 0])) as Record<string, number>;
  const out: MarketResult = { share: zero(), buy: zero(), byRegion: {} };
  clusters.forEach((cl) => {
    const r = clusterShares(cl, offers, moments);
    const w = cl.count / total;
    const reg = (out.byRegion[cl.regionId] ??= { share: zero(), buy: zero(), total: 0 });
    reg.total += cl.count;
    keys.forEach((k) => {
      out.share[k] += r.share[k] * w;
      out.buy[k] += (r.buy[k] ?? 0) * w * calib;
      reg.share[k] += r.share[k] * cl.count;
      reg.buy[k] += (r.buy[k] ?? 0) * cl.count * calib;
    });
  });
  Object.values(out.byRegion).forEach((reg) => {
    keys.forEach((k) => {
      reg.share[k] /= reg.total;
      reg.buy[k] /= reg.total;
    });
  });
  return out;
}

/**
 * Faktor kalibrasi: samakan tingkat beli pemenang di mesin ringan dengan hasil Arena (AI atau offline),
 * supaya angka Strategy Lab konsisten dengan yang dilihat seller.
 */
export function calibrate(clusters: Cluster[], versions: ContentVersion[], moments: string[], winner: string, observedBuyRate: number): number {
  const offers = versions.map((v) => ({ id: v.id, label: `Versi ${v.id}`, version: v, price: v.price }));
  const r = simulateMarket(clusters, offers, moments);
  const engine = r.buy[winner] ?? 0;
  if (!engine || !observedBuyRate) return 1;
  return Math.min(4, Math.max(0.25, observedBuyRate / engine));
}
