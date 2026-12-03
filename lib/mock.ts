/**
 * Mode offline: perkiraan berbasis aturan sederhana.
 * Dipakai saat tidak ada API key, saat AI gagal, atau di GitHub Pages, supaya demo tidak pernah macet.
 */
import { checkClaims } from './claims';
import { formatRupiah } from './data';
import { momentById, type Moment } from './moments';
import { hashString, makeRng } from './rng';
import type {
  Assignment,
  Choice,
  Cluster,
  ClusterResult,
  ContentVersion,
  Critique,
  Persona,
  PersonaComment,
  Stats,
  Summary,
  VersionId,
} from './types';

const SENSORY = ['pedas', 'gurih', 'renyah', 'manis', 'segar', 'lembut', 'wangi', 'nampol', 'ngiler', 'nagih', 'crispy', 'juicy'];
const TRUST = ['asli', 'tanpa pengawet', 'halal', 'homemade', 'original', 'bpom', 'alami', 'garansi', 'ori'];
const PROMO = ['promo', 'diskon', 'gratis ongkir', 'murah', 'hemat', 'cuma', 'bonus', 'cashback', '12.12', 'flash sale'];
const HUMOR = ['habis', 'sebakul', 'auto', 'bikin', 'nambah', 'candu', 'parah', 'wajib'];

export interface Features {
  sensory: number;
  trust: number;
  promo: number;
  humor: number;
  goodLength: boolean;
  visual: boolean;
  kind: ContentVersion['kind'];
}

export function features(v: ContentVersion): Features {
  const c = v.caption.toLowerCase();
  const count = (list: string[]) => list.filter((w) => c.includes(w)).length;
  return {
    sensory: count(SENSORY),
    trust: count(TRUST),
    promo: count(PROMO),
    humor: count(HUMOR),
    goodLength: c.length >= 20 && c.length <= 120,
    visual: Boolean(v.image || v.frames?.length),
    kind: v.kind,
  };
}

export function activeMoments(ids: string[]): Moment[] {
  return ids.map(momentById).filter((m): m is Moment => Boolean(m));
}

export function utility(v: ContentVersion, cl: Cluster, moments: Moment[]) {
  const f = features(v);
  const young = cl.ageBand.startsWith('18') || cl.ageBand.startsWith('25');
  const daily = cl.spendingPerCapita / 30;
  const priceIndex = v.price / daily;
  const sens = moments.reduce((a, m) => a + m.priceSensitivity, 0);
  const promoPull = moments.reduce((a, m) => a + m.promoPull, 0);
  let u = 0.45;
  u += f.goodLength ? 0.2 : 0;
  u += Math.min(f.sensory, 3) * 0.12;
  u += Math.min(f.trust, 2) * (young ? 0.12 : 0.2);
  u += Math.min(f.promo, 2) * (0.1 + cl.incomeMix.rendah * 0.2 + promoPull * 0.5);
  u += Math.min(f.humor, 2) * (young ? 0.14 : 0.05);
  u += f.visual ? 0.3 : 0;
  if (f.kind === 'video') u += young ? 0.18 : 0.04;
  if (f.kind === 'poster') u += f.promo ? 0.1 : -0.04;
  if (f.kind === 'packaging') u += 0.06;
  if (cl.flavor.includes('pedas') && v.caption.toLowerCase().includes('pedas')) u += 0.12;
  u -= priceIndex * 0.16 * (1 + cl.incomeMix.rendah + sens);
  moments.forEach((m) => {
    if (m.regions.includes(cl.regionId)) u += m.regionalBoost;
  });
  const noise = makeRng(hashString(cl.id + v.id + v.caption))() - 0.5;
  u += noise * 0.16;
  return { u, priceIndex, f };
}

function reasonFor(f: Features, priceIndex: number, won: boolean): string {
  if (won) {
    if (f.kind === 'video' && f.humor) return 'Videonya hidup dan captionnya lucu, orang nonton sampai habis';
    if (f.humor && f.sensory) return 'Captionnya lucu, orang langsung kebayang rasanya';
    if (f.trust) return 'Ada kata yang bikin percaya (asli, homemade, tanpa pengawet), harganya jadi terasa wajar';
    if (f.promo) return 'Kesan hematnya kerasa, orang suka promo';
    if (f.sensory) return 'Kata-kata soal rasa bikin penasaran';
    if (f.visual) return f.kind === 'poster' ? 'Pamfletnya jelas, info penting langsung kebaca' : 'Visualnya bikin jempol berhenti scroll';
    return 'Paling jelas maksudnya dibanding yang lain';
  }
  if (priceIndex > 0.6) return 'Kemahalan buat kebanyakan orang di sini';
  if (!f.visual) return 'Nggak ada foto atau video, langsung di-skip';
  if (f.kind === 'poster') return 'Pamfletnya kepenuhan tulisan, capek bacanya';
  if (!f.goodLength) return 'Captionnya kepanjangan atau kependekan buat dibaca sekilas';
  return 'Kalah mencolok dibanding versi lain';
}

const SEE: Record<string, string[]> = {
  photo: ['Fotonya lumayan kelihatan jelas.', 'Hmm, fotonya agak gelap.', 'Produknya kelihatan menggoda.'],
  poster: ['Pamfletnya rame tulisan.', 'Harganya langsung kelihatan di pamflet.', 'Warnanya mencolok juga.'],
  packaging: ['Kemasannya kelihatan rapi.', 'Desain kemasannya agak polos.', 'Kemasannya mirip produk mahal.'],
  video: ['Detik pertama langsung kelihatan produknya.', 'Videonya agak lambat di awal.', 'Wah, videonya hidup.'],
};
const WEIGH_PRICE = ['Harga segini masih masuk lah.', 'Agak mahal sih buat aku.', 'Mending buat beli bakso, sih.'];
const DECIDE: Record<string, string[]> = {
  win: ['Masukin keranjang, checkout sekarang.', 'Oke, beli satu dulu.'],
  pick: ['Simpan dulu di wishlist.', 'Lihat ulasan dulu deh.'],
  skip: ['Skip dulu.', 'Nanti aja, nunggu promo.'],
};
const SAY: Record<string, string[]> = {
  win: ['Ini sih langsung masuk keranjang.', 'Captionnya kena banget, jadi pengin coba.', 'Harga segini masih masuk akal buatku.'],
  pick: ['Lumayan menarik, tapi mau lihat ulasan dulu.', 'Aku lebih tertarik yang ini, tapi belum yakin beli.', 'Simpan dulu di wishlist.'],
  skip: ['Lewat dulu, belum butuh.', 'Kemahalan buat aku.', 'Ongkirnya pasti mahal ke tempatku.', 'Nanti aja deh, nunggu 12.12.'],
};

export function mockCluster(cl: Cluster, samples: Persona[], versions: ContentVersion[], momentIds: string[] = []): ClusterResult {
  const moments = activeMoments(momentIds);
  const scored = versions.map((v) => ({ v, ...utility(v, cl, moments) }));
  const delay = moments.reduce((a, m) => a + m.delay, 0);
  const skipU = 1.0 - cl.internetRate * 0.3 + delay;
  const exps = scored.map((s) => Math.exp(s.u * 2.2));
  const expSkip = Math.exp(skipU * 2.2);
  const sum = exps.reduce((a, b) => a + b, 0) + expSkip;

  const choice: Partial<Record<Choice, number>> = { skip: expSkip / sum };
  const buy: Partial<Record<VersionId, number>> = {};
  const reasons: Partial<Record<VersionId, string>> = {};
  const best = scored.reduce((a, b) => (b.u > a.u ? b : a));
  scored.forEach((s, i) => {
    choice[s.v.id] = exps[i] / sum;
    buy[s.v.id] = Math.min(0.35, Math.max(0.02, 0.1 + 0.12 * (s.u - 0.8) - s.priceIndex * 0.03 - delay * 0.08));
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
    const tone = pick === 'skip' ? 'skip' : pick === best.v.id ? 'win' : 'pick';
    const seen = versions.find((v) => v.id === (pick === 'skip' ? best.v.id : pick))!;
    const k = i + p.id;
    return {
      personaId: p.id,
      choice: pick,
      text: SAY[tone][k % SAY[tone].length],
      thoughts: [SEE[seen.kind][k % 3], WEIGH_PRICE[(k + (p.incomeTier === 'rendah' ? 1 : 0)) % 3], DECIDE[tone][k % 2]],
    };
  });

  return { clusterId: cl.id, choice, buy, reasons, comments, source: 'mock' };
}

export function mockSummary(stats: Stats, versions: ContentVersion[]): Summary {
  const w = versions.find((v) => v.id === stats.winner)!;
  const f = features(w);
  const losingRegions = stats.regions.filter((r) => r.winner !== stats.winner && r.winner !== 'seri');
  return {
    headline: `Versi ${stats.winner} ${stats.multiplier.toFixed(1).replace('.', ',')}× lebih laku. Yang ini layak dipasang iklan.`,
    reasons: [
      reasonFor(f, 0, true),
      f.visual ? 'Visualnya bantu nahan orang biar nggak scroll lewat' : 'Captionnya tetap jalan walau tanpa visual',
      `Harga ${formatRupiah(w.price)} masih masuk buat kebanyakan pembeli`,
    ],
    suggestions: [
      `Pakai caption Versi ${stats.winner} buat konten utama`,
      f.visual ? 'Coba visual close-up yang lebih terang, biar makin banyak yang klik' : 'Tambahin foto produk yang terang dan close-up',
      losingRegions.length
        ? `Bikin versi khusus buat ${losingRegions.map((r) => r.regionName).join(', ')}`
        : 'Coba tes harga sedikit lebih murah, siapa tahu makin banyak yang checkout',
    ],
    source: 'mock',
  };
}

export function mockCritique(stats: Stats, versions: ContentVersion[]): Critique {
  const w = versions.find((v) => v.id === stats.winner)!;
  const others = versions.filter((v) => v.id !== w.id);
  const wf = features(w);
  const skipShare = stats.total ? stats.skipped / stats.total : 0;
  const losing = stats.regions.filter((r) => r.winner !== stats.winner && r.winner !== 'seri').map((r) => r.regionName);
  const notes: string[] = [];
  notes.push(`${Math.round(skipShare * 100)}% pembeli langsung scroll lewat. ${w.kind === 'video' ? '3 detik pertama harus langsung nunjukin produk.' : 'Visual pertama harus lebih nendang.'}`);
  if (wf.humor || wf.sensory) notes.push(`Kalimat di Versi ${w.id} itu kuat, pertahankan.`);
  else notes.push(`Caption Versi ${w.id} masih datar. Tambahin satu kata yang bikin kebayang rasanya.`);
  const sensitive = stats.regions.filter((r) => r.regionId !== 'jawa' && r.winner !== stats.winner).length > 0;
  if (sensitive || losing.length) notes.push(`${losing.length ? losing.join(', ') : 'Luar Jawa'} lebih peka harga. Coba turunin sedikit.`);
  if (!wf.trust) notes.push('Belum ada alasan buat percaya. Sebut bahan atau cara bikinnya.');

  // Pinjam satu frasa rasa dari versi lain (mis. "pedasnya nampol") kalau pemenang belum punya.
  const segments = others.flatMap((o) => o.caption.split(/[,.!?]/).map((x) => x.trim()));
  const fresh = (seg: string) => seg.length > 3 && !w.caption.toLowerCase().includes(seg.toLowerCase());
  const borrowed =
    (!wf.sensory && segments.find((seg) => /pedas|nampol|gurih|renyah|manis|nagih/i.test(seg) && fresh(seg))) ||
    (!wf.humor && segments.find((seg) => /habis|sebakul|nambah|candu/i.test(seg) && fresh(seg))) ||
    segments.find((seg) => /tanpa pengawet|asli|halal|alami/i.test(seg) && fresh(seg));
  const extra = borrowed ? ` ${borrowed[0].toUpperCase()}${borrowed.slice(1)}.` : '';
  const caption = `${w.caption.trim().replace(/[.!]?$/, '.')}${extra}`.slice(0, 120);
  const price = Math.max(1000, Math.round((w.price * (losing.length ? 0.93 : 0.97)) / 500) * 500);
  return {
    notes: notes.slice(0, 4),
    risks: checkClaims(versions),
    versionC: {
      caption,
      price,
      visualTip: w.kind === 'video' ? 'Buka video dengan close-up produk di detik pertama, lalu suapan pertama.' : 'Foto close-up, cahaya terang dari samping, latar polos.',
    },
    source: 'mock',
  };
}

export function mockAsk(p: Persona, a: Assignment | undefined, versions: ContentVersion[], question: string): string {
  const q = question.toLowerCase();
  const chosen = a && a.choice !== 'skip' ? versions.find((v) => v.id === a.choice) : undefined;
  if (q.includes('ai') && (q.includes('kamu') || q.includes('robot'))) return `Iya, aku persona sintetis. Tapi jawabanku disusun dari profil ${p.occupation} umur ${p.age} di ${p.city}.`;
  if (q.includes('harga') || q.includes('mahal') || q.includes('berapa')) {
    const target = chosen?.price ?? versions[0].price;
    const ok = Math.round((target * (p.incomeTier === 'rendah' ? 0.85 : 0.95)) / 1000) * 1000;
    return `Jujur, buat aku yang ${p.occupation} di ${p.city}, ${formatRupiah(ok)} lebih masuk. Apalagi kalau ongkirnya murah.`;
  }
  if (!a || a.choice === 'skip')
    return `Tadi aku skip. ${p.incomeTier === 'rendah' ? 'Lagi hemat, ' : ''}belum ada yang bikin aku berhenti scroll. Kalau fotonya lebih menggoda dan ada promo, mungkin aku lirik.`;
  if (a.bought) return `Aku beli Versi ${a.choice}. "${chosen?.caption.slice(0, 40)}…" itu kena banget, langsung kebayang. Harganya juga masih oke.`;
  return `Aku tertarik Versi ${a.choice}, tapi belum beli. Mau lihat ulasan dulu, takut rasanya nggak sesuai foto.`;
}
