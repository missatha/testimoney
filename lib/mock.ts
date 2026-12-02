/**
 * Mode offline: perkiraan berbasis aturan sederhana.
 * Dipakai saat tidak ada API key atau saat panggilan AI gagal, supaya demo tidak pernah macet.
 */
import { formatRupiah } from './data';
import { hashString, makeRng } from './rng';
import type { Choice, Cluster, ClusterResult, ContentVersion, Persona, PersonaComment, Stats, Summary, VersionId } from './types';

const SENSORY = ['pedas', 'gurih', 'renyah', 'manis', 'segar', 'lembut', 'wangi', 'nampol', 'ngiler', 'nagih', 'crispy', 'juicy'];
const TRUST = ['asli', 'tanpa pengawet', 'halal', 'homemade', 'original', 'bpom', 'alami', 'garansi', 'ori'];
const PROMO = ['promo', 'diskon', 'gratis ongkir', 'murah', 'hemat', 'cuma', 'bonus', 'cashback'];
const HUMOR = ['habis', 'sebakul', 'auto', 'bikin', 'nambah', 'candu', 'parah', 'wajib'];

interface Features {
  sensory: number;
  trust: number;
  promo: number;
  humor: number;
  goodLength: boolean;
  image: boolean;
}

function features(v: ContentVersion): Features {
  const c = v.caption.toLowerCase();
  const count = (list: string[]) => list.filter((w) => c.includes(w)).length;
  return {
    sensory: count(SENSORY),
    trust: count(TRUST),
    promo: count(PROMO),
    humor: count(HUMOR),
    goodLength: c.length >= 20 && c.length <= 110,
    image: Boolean(v.image),
  };
}

function utility(v: ContentVersion, cl: Cluster): { u: number; priceIndex: number; f: Features } {
  const f = features(v);
  const young = cl.ageBand.startsWith('18') || cl.ageBand.startsWith('25');
  const daily = cl.spendingPerCapita / 30;
  const priceIndex = v.price / daily;
  let u = 0.45;
  u += f.goodLength ? 0.2 : 0;
  u += Math.min(f.sensory, 3) * 0.12;
  u += Math.min(f.trust, 2) * (young ? 0.12 : 0.2);
  u += Math.min(f.promo, 2) * (0.1 + cl.incomeMix.rendah * 0.2);
  u += Math.min(f.humor, 2) * (young ? 0.14 : 0.05);
  u += f.image ? 0.3 : 0;
  if (cl.flavor.includes('pedas') && v.caption.toLowerCase().includes('pedas')) u += 0.12;
  u -= priceIndex * 0.16 * (1 + cl.incomeMix.rendah);
  const noise = makeRng(hashString(cl.id + v.id + v.caption))() - 0.5;
  u += noise * 0.16;
  return { u, priceIndex, f };
}

function reasonFor(f: Features, priceIndex: number, won: boolean): string {
  if (won) {
    if (f.humor && f.sensory) return 'Caption lucu dan bikin langsung membayangkan rasanya';
    if (f.trust) return 'Klaim kepercayaan (asli/tanpa pengawet) membuat harga terasa wajar';
    if (f.promo) return 'Ada kesan hemat dan promo yang menarik';
    if (f.sensory) return 'Kata-kata rasa di caption bikin penasaran';
    if (f.image) return 'Fotonya menarik perhatian saat scroll';
    return 'Paling jelas di antara pilihan yang ada';
  }
  if (priceIndex > 0.6) return 'Harganya terasa mahal untuk kebanyakan orang di kelompok ini';
  if (!f.image) return 'Tanpa foto, banyak yang langsung scroll lewat';
  if (!f.goodLength) return 'Caption terlalu pendek atau terlalu panjang untuk dibaca sekilas';
  return 'Kurang menonjol dibanding versi lain';
}

const COMMENT_BANK: Record<string, string[]> = {
  win: ['Ini sih langsung masuk keranjang.', 'Captionnya kena banget, jadi pengin coba.', 'Harga segini masih masuk akal buatku.', 'Fotonya bikin ngiler, checkout ah.'],
  pick: ['Lumayan menarik, tapi mau lihat ulasan dulu.', 'Aku lebih tertarik yang ini, tapi belum yakin beli.', 'Simpan dulu di wishlist.'],
  skip: ['Lewat dulu, belum butuh.', 'Kemahalan buat aku.', 'Ongkirnya pasti mahal ke tempatku.', 'Biasa aja, nggak ada yang beda.'],
};

export function mockCluster(cl: Cluster, samples: Persona[], versions: ContentVersion[]): ClusterResult {
  const scored = versions.map((v) => ({ v, ...utility(v, cl) }));
  const skipU = 1.0 - cl.internetRate * 0.3;
  const exps = scored.map((s) => Math.exp(s.u * 2.2));
  const expSkip = Math.exp(skipU * 2.2);
  const sum = exps.reduce((a, b) => a + b, 0) + expSkip;

  const choice: Partial<Record<Choice, number>> = { skip: expSkip / sum };
  const buy: Partial<Record<VersionId, number>> = {};
  const reasons: Partial<Record<VersionId, string>> = {};
  const best = scored.reduce((a, b) => (b.u > a.u ? b : a));
  scored.forEach((s, i) => {
    choice[s.v.id] = exps[i] / sum;
    buy[s.v.id] = Math.min(0.35, Math.max(0.02, 0.1 + 0.12 * (s.u - 0.8) - s.priceIndex * 0.03));
    reasons[s.v.id] = reasonFor(s.f, s.priceIndex, s === best);
  });

  const rng = makeRng(hashString(cl.id + 'c'));
  const comments: PersonaComment[] = samples.slice(0, 4).map((p, i) => {
    const r = rng();
    let acc = 0;
    let pick: Choice = 'skip';
    for (const id of [...versions.map((v) => v.id), 'skip'] as Choice[]) {
      acc += choice[id] ?? 0;
      if (r <= acc) {
        pick = id;
        break;
      }
    }
    const bank = pick === 'skip' ? COMMENT_BANK.skip : pick === best.v.id ? COMMENT_BANK.win : COMMENT_BANK.pick;
    return { personaId: p.id, choice: pick, text: bank[(i + p.id) % bank.length] };
  });

  return { clusterId: cl.id, choice, buy, reasons, comments, source: 'mock' };
}

export function mockSummary(stats: Stats, versions: ContentVersion[]): Summary {
  const w = versions.find((v) => v.id === stats.winner)!;
  const f = features(w);
  const losingRegions = stats.regions.filter((r) => r.winner !== stats.winner && r.winner !== 'seri');
  const reasons = [
    reasonFor(f, 0, true),
    f.image ? 'Foto produk membantu menahan orang berhenti scroll' : 'Caption bekerja meski tanpa foto',
    `Harga ${formatRupiah(w.price)} masih diterima mayoritas panel`,
  ];
  const suggestions = [
    `Pakai caption Versi ${stats.winner} sebagai konten utama`,
    f.image ? 'Uji foto close-up yang lebih terang untuk menaikkan klik' : 'Tambahkan foto produk yang terang dan close-up',
    losingRegions.length
      ? `Buat versi khusus untuk ${losingRegions.map((r) => r.regionName).join(', ')}`
      : 'Coba uji harga sedikit lebih rendah untuk menaikkan pembelian',
  ];
  return {
    headline: `Versi ${stats.winner} ${stats.multiplier.toFixed(1).replace('.', ',')}× lebih laku dari runner-up`,
    reasons,
    suggestions,
    source: 'mock',
  };
}
