/**
 * Mode offline: perkiraan berbasis aturan sederhana.
 * Dipakai saat tidak ada API key, saat AI gagal, atau di GitHub Pages, supaya demo tidak pernah macet.
 */
import { checkClaims } from './claims';
import { formatRupiah } from './data';
import { getLang, num, tr } from './lang';
import { occLabel, regionName } from './labels';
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

// Keyword lists cover Indonesian and English captions.
const SENSORY = ['pedas', 'gurih', 'renyah', 'manis', 'segar', 'lembut', 'wangi', 'nampol', 'ngiler', 'nagih', 'crispy', 'juicy', 'spicy', 'savory', 'sweet', 'fresh', 'tasty', 'delicious'];
const TRUST = ['asli', 'tanpa pengawet', 'halal', 'homemade', 'original', 'bpom', 'alami', 'garansi', 'ori', 'real', 'no preservatives', 'natural', 'guarantee'];
const PROMO = ['promo', 'diskon', 'gratis ongkir', 'murah', 'hemat', 'cuma', 'bonus', 'cashback', '12.12', 'flash sale', 'discount', 'free shipping', 'cheap', 'save', 'only'];
const HUMOR = ['habis', 'sebakul', 'auto', 'bikin', 'nambah', 'candu', 'parah', 'wajib', 'gone', 'whole pot', 'addictive', 'seriously', 'must'];

export interface Features {
  sensory: number;
  trust: number;
  promo: number;
  humor: number;
  goodLength: boolean;
  visual: boolean;
  kind: ContentVersion['kind'];
  look?: ContentVersion['look'];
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
    look: v.look,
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
  // Measured image quality: dim, flat images lose attention; bright, colorful ones gain it.
  if (f.look) {
    u += Math.max(-0.35, Math.min(0.2, (f.look.brightness - 0.5) * 0.8));
    u += (f.look.contrast - 0.5) * 0.15 + (f.look.colorfulness - 0.3) * 0.25;
  }
  if (f.kind === 'video') u += young ? 0.18 : 0.04;
  if (f.kind === 'poster') u += f.promo ? 0.1 : -0.04;
  if (f.kind === 'packaging') u += 0.06;
  if (cl.flavor.includes('pedas') && /pedas|spicy/.test(v.caption.toLowerCase())) u += 0.12;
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
    if (f.kind === 'video' && f.humor) return tr('The video feels alive and the caption is funny; people watch to the end', 'Videonya hidup dan captionnya lucu, orang nonton sampai habis');
    if (f.humor && f.sensory) return tr('The caption is funny and people can instantly imagine the taste', 'Captionnya lucu, orang langsung kebayang rasanya');
    if (f.trust) return tr('Trust words (real, homemade, no preservatives) make the price feel fair', 'Ada kata yang bikin percaya (asli, homemade, tanpa pengawet), harganya jadi terasa wajar');
    if (f.promo) return tr('It feels like a good deal, and people love promos', 'Kesan hematnya kerasa, orang suka promo');
    if (f.sensory) return tr('Words about taste spark curiosity', 'Kata-kata soal rasa bikin penasaran');
    if (f.look && f.look.brightness > 0.6 && f.look.colorfulness > 0.3)
      return tr('Bright, colorful visual that makes the product pop', 'Visualnya terang dan berwarna, produknya langsung menonjol');
    if (f.visual)
      return f.kind === 'poster'
        ? tr('The flyer is clear; key info is readable at a glance', 'Pamfletnya jelas, info penting langsung kebaca')
        : tr('The visual stops thumbs from scrolling', 'Visualnya bikin jempol berhenti scroll');
    return tr('Clearest message of all the versions', 'Paling jelas maksudnya dibanding yang lain');
  }
  if (priceIndex > 0.6) return tr('Too pricey for most people here', 'Kemahalan buat kebanyakan orang di sini');
  if (!f.visual) return tr('No photo or video, so it gets skipped', 'Nggak ada foto atau video, langsung di-skip');
  if (f.look && f.look.brightness < 0.38) return tr('The visual is dim; the product is hard to see', 'Visualnya redup, produknya susah kelihatan');
  if (f.kind === 'poster') return tr('The flyer is crammed with text, tiring to read', 'Pamfletnya kepenuhan tulisan, capek bacanya');
  if (!f.goodLength) return tr('The caption is too long or too short to skim', 'Captionnya kepanjangan atau kependekan buat dibaca sekilas');
  return tr('Less eye-catching than the other versions', 'Kalah mencolok dibanding versi lain');
}

const PHRASES = {
  id: {
    see: {
      photo: ['Fotonya lumayan kelihatan jelas.', 'Hmm, fotonya agak gelap.', 'Produknya kelihatan menggoda.'],
      poster: ['Pamfletnya rame tulisan.', 'Harganya langsung kelihatan di pamflet.', 'Warnanya mencolok juga.'],
      packaging: ['Kemasannya kelihatan rapi.', 'Desain kemasannya agak polos.', 'Kemasannya mirip produk mahal.'],
      video: ['Detik pertama langsung kelihatan produknya.', 'Videonya agak lambat di awal.', 'Wah, videonya hidup.'],
    } as Record<string, string[]>,
    weigh: ['Harga segini masih masuk lah.', 'Agak mahal sih buat aku.', 'Mending buat beli bakso, sih.'],
    decide: {
      win: ['Masukin keranjang, checkout sekarang.', 'Oke, beli satu dulu.'],
      pick: ['Simpan dulu di wishlist.', 'Lihat ulasan dulu deh.'],
      skip: ['Skip dulu.', 'Nanti aja, nunggu promo.'],
    } as Record<string, string[]>,
    say: {
      win: ['Ini sih langsung masuk keranjang.', 'Captionnya kena banget, jadi pengin coba.', 'Harga segini masih masuk akal buatku.'],
      pick: ['Lumayan menarik, tapi mau lihat ulasan dulu.', 'Aku lebih tertarik yang ini, tapi belum yakin beli.', 'Simpan dulu di wishlist.'],
      skip: ['Lewat dulu, belum butuh.', 'Kemahalan buat aku.', 'Ongkirnya pasti mahal ke tempatku.', 'Nanti aja deh, nunggu 12.12.'],
    } as Record<string, string[]>,
  },
  en: {
    see: {
      photo: ['The photo is pretty clear.', 'Hmm, the photo is a bit dark.', 'The product looks tempting.'],
      poster: ['The flyer is packed with text.', 'The price jumps right out of the flyer.', 'The colors really pop.'],
      packaging: ['The packaging looks neat.', 'The packaging design is a bit plain.', 'The packaging looks premium.'],
      video: ['The product shows up in the first second.', 'The video starts a bit slow.', 'Wow, the video feels alive.'],
    } as Record<string, string[]>,
    weigh: ['This price is still okay.', 'A bit pricey for me.', "I'd rather spend it on meatball soup."],
    decide: {
      win: ['Into the cart, checking out now.', 'Okay, buying one first.'],
      pick: ['Saving it to my wishlist.', "I'll check the reviews first."],
      skip: ['Skipping for now.', "Later, I'll wait for a promo."],
    } as Record<string, string[]>,
    say: {
      win: ['Straight into the cart.', 'The caption really hits, now I want to try it.', 'This price makes sense for me.'],
      pick: ['Pretty interesting, but I want to read reviews first.', "I like this one more, but I'm not sure I'll buy.", 'Saving it to my wishlist.'],
      skip: ["Passing for now, don't need it yet.", 'Too pricey for me.', 'Shipping to my place must be expensive.', "Later, I'll wait for 12.12."],
    } as Record<string, string[]>,
  },
};

const pickOf = <T,>(list: T[], seed: number) => list[Math.abs(seed) % list.length];

/** First thought: reacts to what is actually in the version (measured image look, kind, caption). */
function seeThought(v: ContentVersion, seed: number): string {
  const f = features(v);
  const en = getLang() === 'en';
  const L = (e: string[], i: string[]) => (en ? e : i);
  // Every other persona reacts to the caption instead of the visual, when the caption has something to react to.
  if (seed % 2 === 0 && (f.sensory || f.humor || f.trust || f.promo)) {
    if (f.humor || f.sensory)
      return pickOf(L(['The caption makes me imagine the taste.', 'Ha, that line is fun.', 'Okay, now I can almost taste it.'], ['Captionnya bikin kebayang rasanya.', 'Haha, kalimatnya lucu.', 'Oke, jadi kebayang rasanya.']), seed);
    if (f.trust) return pickOf(L(['"No preservatives" sounds reassuring.', 'Homemade? I like that.'], ['"Tanpa pengawet" bikin tenang.', 'Homemade? Suka nih.']), seed);
    return pickOf(L(['A promo, nice.', 'Discount and free shipping? Tempting.'], ['Ada promo, lumayan.', 'Diskon plus gratis ongkir? Menggoda.']), seed);
  }
  if (!f.visual) return pickOf(L(['Just text, no picture.', 'No photo? Hard to judge.'], ['Cuma tulisan, nggak ada gambar.', 'Nggak ada foto? Susah nilainya.']), seed);
  if (v.kind === 'video')
    return pickOf(L(['The product shows up in the first second.', 'The video starts a bit slow.', 'Wow, the video feels alive.'], ['Detik pertama langsung kelihatan produknya.', 'Videonya agak lambat di awal.', 'Wah, videonya hidup.']), seed);
  const lk = f.look;
  if (lk && lk.brightness < 0.38)
    return pickOf(L(['The photo is a bit dark.', "Hard to see the product, it's dim.", 'Looks gloomy, not very appetizing.'], ['Fotonya agak gelap.', 'Produknya susah kelihatan, redup.', 'Kelihatan suram, kurang menggugah.']), seed);
  if (v.kind === 'poster')
    return pickOf(L(['Lots of text on this flyer.', 'The price jumps out right away.', 'Loud colors, hard to miss.'], ['Pamfletnya rame tulisan.', 'Harganya langsung kelihatan.', 'Warnanya ngejreng, susah dilewatin.']), seed);
  if (v.kind === 'packaging')
    return pickOf(L(['The packaging looks neat.', 'I can read the brand right away.', 'Busy packaging, takes a while to read.'], ['Kemasannya kelihatan rapi.', 'Mereknya langsung kebaca.', 'Kemasannya rame, lama bacanya.']), seed);
  if (lk && lk.brightness > 0.6 && lk.colorfulness > 0.3)
    return pickOf(L(['Bright and colorful, it caught my eye.', 'The product really pops.', 'Looks fresh and appetizing.'], ['Terang dan berwarna, langsung narik mata.', 'Produknya menonjol banget.', 'Kelihatan segar dan menggugah.']), seed);
  return pickOf(L(['The photo is clear enough.', 'Looks okay, nothing special.', 'Neat, but a bit plain.'], ['Fotonya cukup jelas.', 'Lumayan, tapi biasa aja.', 'Rapi, tapi agak polos.']), seed);
}

/** Second thought: weighs this version's price against the persona's own budget. */
function weighThought(v: ContentVersion, cl: Cluster, p: Persona, seed: number): string {
  const en = getLang() === 'en';
  const L = (e: string[], i: string[]) => (en ? e : i);
  const budget = (cl.spendingPerCapita / 30) * (p.incomeTier === 'rendah' ? 0.7 : p.incomeTier === 'atas' ? 1.6 : 1);
  const burden = v.price / budget;
  const rp = formatRupiah(v.price);
  if (burden > 0.75)
    return pickOf(L([`${rp} is too much for me right now.`, "I'd rather spend it on meatball soup.", `${rp}? I'll wait for a promo.`], [`${rp} kemahalan buat aku sekarang.`, 'Mending buat beli bakso, sih.', `${rp}? Nunggu promo aja.`]), seed);
  if (burden > 0.45)
    return pickOf(L(['A bit pricey for me.', `${rp} is okay if it's really good.`, 'I need to think about the price.'], ['Agak mahal sih buat aku.', `${rp} oke kalau memang enak.`, 'Harganya perlu dipikir dulu.']), seed);
  return pickOf(L(['This price is still fine.', `${rp} is affordable.`, 'Cheap enough to just try.'], ['Harga segini masih masuk.', `${rp} masih terjangkau.`, 'Cukup murah buat dicoba.']), seed);
}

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
    const P = PHRASES[getLang()];
    return {
      personaId: p.id,
      choice: pick,
      text: P.say[tone][k % P.say[tone].length],
      thoughts: [seeThought(seen, p.id * 7 + i), weighThought(seen, cl, p, p.id * 13 + i), P.decide[tone][(p.id + i) % P.decide[tone].length]],
    };
  });

  return { clusterId: cl.id, choice, buy, reasons, comments, source: 'mock' };
}

export function mockSummary(stats: Stats, versions: ContentVersion[]): Summary {
  const w = versions.find((v) => v.id === stats.winner)!;
  const f = features(w);
  const losingRegions = stats.regions.filter((r) => r.winner !== stats.winner && r.winner !== 'seri');
  const losingNames = losingRegions.map((r) => regionName({ id: r.regionId, name: r.regionName })).join(', ');
  const x = num(stats.multiplier, 1);
  return {
    headline: tr(`Version ${stats.winner} sells ${x}× more. This one is worth putting ads behind.`, `Versi ${stats.winner} ${x}× lebih laku. Yang ini layak dipasang iklan.`),
    reasons: [
      reasonFor(f, 0, true),
      f.visual
        ? tr('The visual keeps people from scrolling past', 'Visualnya bantu nahan orang biar nggak scroll lewat')
        : tr('The caption still works without a visual', 'Captionnya tetap jalan walau tanpa visual'),
      tr(`${formatRupiah(w.price)} is still affordable for most buyers`, `Harga ${formatRupiah(w.price)} masih masuk buat kebanyakan pembeli`),
    ],
    suggestions: [
      tr(`Use Version ${stats.winner}'s caption for your main content`, `Pakai caption Versi ${stats.winner} buat konten utama`),
      f.visual
        ? tr('Try a brighter close-up visual to get even more clicks', 'Coba visual close-up yang lebih terang, biar makin banyak yang klik')
        : tr('Add a bright, close-up product photo', 'Tambahin foto produk yang terang dan close-up'),
      losingRegions.length
        ? tr(`Make a dedicated version for ${losingNames}`, `Bikin versi khusus buat ${losingNames}`)
        : tr('Try testing a slightly lower price; more people might check out', 'Coba tes harga sedikit lebih murah, siapa tahu makin banyak yang checkout'),
    ],
    source: 'mock',
  };
}

export function mockCritique(stats: Stats, versions: ContentVersion[]): Critique {
  const w = versions.find((v) => v.id === stats.winner)!;
  const others = versions.filter((v) => v.id !== w.id);
  const wf = features(w);
  const skipShare = stats.total ? stats.skipped / stats.total : 0;
  const losing = stats.regions
    .filter((r) => r.winner !== stats.winner && r.winner !== 'seri')
    .map((r) => regionName({ id: r.regionId, name: r.regionName }));
  const notes: string[] = [];
  const skipPct = Math.round(skipShare * 100);
  notes.push(
    w.kind === 'video'
      ? tr(`${skipPct}% of shoppers scrolled right past. The first 3 seconds must show the product.`, `${skipPct}% pembeli langsung scroll lewat. 3 detik pertama harus langsung nunjukin produk.`)
      : tr(`${skipPct}% of shoppers scrolled right past. The first visual needs more punch.`, `${skipPct}% pembeli langsung scroll lewat. Visual pertama harus lebih nendang.`),
  );
  if (wf.humor || wf.sensory) notes.push(tr(`The line in Version ${w.id} is strong. Keep it.`, `Kalimat di Versi ${w.id} itu kuat, pertahankan.`));
  else notes.push(tr(`Version ${w.id}'s caption is still flat. Add one word that makes people imagine the taste.`, `Caption Versi ${w.id} masih datar. Tambahin satu kata yang bikin kebayang rasanya.`));
  const sensitive = stats.regions.filter((r) => r.regionId !== 'jawa' && r.winner !== stats.winner).length > 0;
  const where = losing.length ? losing.join(', ') : tr('Outside Java', 'Luar Jawa');
  if (sensitive || losing.length) notes.push(tr(`${where} is more price-sensitive. Try lowering it a bit.`, `${where} lebih peka harga. Coba turunin sedikit.`));
  if (!wf.trust) notes.push(tr('No reason to trust it yet. Mention the ingredients or how it is made.', 'Belum ada alasan buat percaya. Sebut bahan atau cara bikinnya.'));

  // Pinjam satu frasa rasa dari versi lain (mis. "pedasnya nampol") kalau pemenang belum punya.
  const segments = others.flatMap((o) => o.caption.split(/[,.!?]/).map((x) => x.trim()));
  const fresh = (seg: string) => seg.length > 3 && !w.caption.toLowerCase().includes(seg.toLowerCase());
  const borrowed =
    (!wf.sensory && segments.find((seg) => /pedas|nampol|gurih|renyah|manis|nagih|spicy|savory|crispy|sweet/i.test(seg) && fresh(seg))) ||
    (!wf.humor && segments.find((seg) => /habis|sebakul|nambah|candu|gone|whole pot|addictive/i.test(seg) && fresh(seg))) ||
    segments.find((seg) => /tanpa pengawet|asli|halal|alami|no preservatives|real|natural/i.test(seg) && fresh(seg));
  const extra = borrowed ? ` ${borrowed[0].toUpperCase()}${borrowed.slice(1)}.` : '';
  const caption = `${w.caption.trim().replace(/[.!]?$/, '.')}${extra}`.slice(0, 120);
  const price = Math.max(1000, Math.round((w.price * (losing.length ? 0.93 : 0.97)) / 500) * 500);
  return {
    notes: notes.slice(0, 4),
    risks: checkClaims(versions),
    versionC: {
      caption,
      price,
      visualTip:
        w.kind === 'video'
          ? tr('Open with a product close-up in the first second, then the first bite.', 'Buka video dengan close-up produk di detik pertama, lalu suapan pertama.')
          : tr('Close-up photo, bright side lighting, plain background.', 'Foto close-up, cahaya terang dari samping, latar polos.'),
    },
    source: 'mock',
  };
}

export function mockAsk(p: Persona, a: Assignment | undefined, versions: ContentVersion[], question: string): string {
  const q = question.toLowerCase();
  const chosen = a && a.choice !== 'skip' ? versions.find((v) => v.id === a.choice) : undefined;
  const job = occLabel(p.occupation);
  if (/\bai\b|robot|bot\b/.test(q))
    return tr(
      `Yes, I'm a synthetic persona. But my answers come from the profile of a ${p.age}-year-old ${job} in ${p.city}.`,
      `Iya, aku persona sintetis. Tapi jawabanku disusun dari profil ${job} umur ${p.age} di ${p.city}.`,
    );
  if (/harga|mahal|berapa|price|expensive|cost|how much/.test(q)) {
    const target = chosen?.price ?? versions[0].price;
    const ok = Math.round((target * (p.incomeTier === 'rendah' ? 0.85 : 0.95)) / 1000) * 1000;
    return tr(
      `Honestly, as a ${job} in ${p.city}, ${formatRupiah(ok)} works better for me. Especially if shipping is cheap.`,
      `Jujur, buat aku yang ${job} di ${p.city}, ${formatRupiah(ok)} lebih masuk. Apalagi kalau ongkirnya murah.`,
    );
  }
  if (!a || a.choice === 'skip')
    return tr(
      `I skipped it. ${p.incomeTier === 'rendah' ? "I'm saving money, and " : ''}nothing made me stop scrolling. A more tempting photo and a promo might get my attention.`,
      `Tadi aku skip. ${p.incomeTier === 'rendah' ? 'Lagi hemat, ' : ''}belum ada yang bikin aku berhenti scroll. Kalau fotonya lebih menggoda dan ada promo, mungkin aku lirik.`,
    );
  if (a.bought)
    return tr(
      `I bought Version ${a.choice}. "${chosen?.caption.slice(0, 40)}…" really hit, I could picture it right away. The price is fine too.`,
      `Aku beli Versi ${a.choice}. "${chosen?.caption.slice(0, 40)}…" itu kena banget, langsung kebayang. Harganya juga masih oke.`,
    );
  return tr(
    `I like Version ${a.choice}, but haven't bought it. I want to read reviews first, in case it doesn't taste like the photo.`,
    `Aku tertarik Versi ${a.choice}, tapi belum beli. Mau lihat ulasan dulu, takut rasanya nggak sesuai foto.`,
  );
}
