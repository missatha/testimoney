'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { META, REGIONS, formatRupiah, regionPopulation } from '@/lib/data';
import { buildPanel } from '@/lib/personas';
import type { Persona } from '@/lib/types';
import { num, useT } from '@/lib/i18n';
import { flavorOf, occLabel, regionName, tierLabel } from '@/lib/labels';
import { Portrait } from './Faces';
import WipeStory from './WipeStory';
import IndonesiaMap from './IndonesiaMap';
import Loader from './Loader';
import { CountUp, useReveal } from './Motion';
import SiteFooter from './SiteFooter';
import SiteNav from './SiteNav';

const HERO_COLORS = ['#1E3A8A', '#F59E0B', '#D6D3D1', '#F59E0B', '#1E3A8A', '#F59E0B', '#D6D3D1', '#F59E0B'];
const ROOTS = [
  {
    en: ['Feedback comes from people who love you', 'Friends, family, or a partner will say it looks great. The real buyers are strangers.'],
    id: ['Pendapatnya dari orang dekat', 'Teman, keluarga, atau pacar pasti bilang bagus. Padahal yang beli nanti orang asing.'],
  },
  {
    en: ['The only test is the real market', 'You find out after it is posted and produced. If it misses, the capital, stock, time, and moment are already gone.'],
    id: ['Tesnya langsung di pasar beneran', 'Baru ketahuan setelah diposting dan diproduksi. Kalau meleset, modal, stok, waktu, dan momennya sudah terlanjur hilang.'],
  },
  {
    en: ['Market research is out of reach', 'Surveys and focus groups take weeks and cost a lot. They were not built for small businesses.'],
    id: ['Riset pasar nggak kejangkau', 'Survei dan focus group butuh waktu berminggu-minggu dan biaya besar. Bukan dibuat untuk UMKM.'],
  },
];

const WHY = [
  { k: ['Feedback from', 'Pendapat dari'], old: ['Friends and family (biased)', 'Teman dan keluarga (bias)'], neu: ['1,000 shoppers across 38 provinces', '1.000 calon pembeli dari 38 provinsi'] },
  { k: ['You find out', 'Tahu hasilnya'], old: ['After posting and producing', 'Setelah posting dan produksi'], neu: ['Before anything goes out', 'Sebelum apa pun keluar'] },
  { k: ['Time', 'Waktu'], old: ['Weeks', 'Berminggu-minggu'], neu: ['Minutes', 'Beberapa menit'] },
  { k: ['Cost of a miss', 'Kalau meleset'], old: ['Capital, stock, and the moment', 'Modal, stok, dan momen hilang'], neu: ['Edit and retest', 'Tinggal revisi dan tes ulang'] },
  { k: ['Output', 'Hasilnya'], old: ['"It sold" or "it didn\'t"', '"Laku" atau "nggak"'], neu: ['Reasons from each buyer group + a better version', 'Alasan dari tiap kelompok pembeli + versi perbaikan'] },
];

const VOICES = [
  { en: 'If the photo is dark, I scroll right past.', id: 'Kalau fotonya gelap, langsung aku scroll.', who: 'Nadia, 22 · Medan' },
  { en: 'I check the price first, then the reviews.', id: 'Aku lihat harga dulu, baru ulasan.', who: 'Bambang, 47 · Semarang' },
  { en: 'Free shipping matters more to me than a discount.', id: 'Gratis ongkir lebih penting buatku daripada diskon.', who: 'Maria, 35 · Kupang' },
  { en: 'Funny captions make me stop and read.', id: 'Caption lucu bikin aku berhenti dan baca.', who: 'Rizky, 19 · Depok' },
  { en: 'Seeing ‘no preservatives’ makes me trust it more.', id: 'Ada tulisan ‘tanpa pengawet’ bikin aku lebih percaya.', who: 'Siti, 41 · Makassar' },
  { en: 'Shipping to Papua takes long, so it has to last.', id: 'Kirim ke Papua lama, jadi harus awet.', who: 'Yohanes, 38 · Jayapura' },
];


const HERO_BUBBLES = [
  { en: 'That photo makes me hungry. Checking out.', id: 'Fotonya bikin ngiler, checkout ah.', who: 'Putri, 19 · Bandung', side: 'left' },
  { en: 'Rp29k? Still reasonable.', id: 'Rp29 ribu? Masih masuk akal.', who: 'Rina, 31 · Surabaya', side: 'right' },
  { en: 'Skip for now, shipping here is pricey.', id: 'Skip dulu, ongkir ke sini mahal.', who: 'Yohanes, 38 · Jayapura', side: 'left' },
];


export default function Landing() {
  const { t } = useT();
  const [loading, setLoading] = useState(true);
  const [hover, setHover] = useState<string | null>(null);
  const [flipped, setFlipped] = useState<number | null>(null);
  const [voice, setVoice] = useState(0);
  useReveal('.lsec > *, .roots li, .why-row, .pcard, .stats4 > div', [loading]);
  useEffect(() => {
    const id = setInterval(() => setVoice((v) => (v + 1) % VOICES.length), 4200);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      if (sessionStorage.getItem('tm-loaded')) setLoading(false);
    } catch {
      /* sessionStorage tidak tersedia: tampilkan loader */
    }
  }, []);
  const done = useCallback(() => {
    setLoading(false);
    try {
      sessionStorage.setItem('tm-loaded', '1');
    } catch {
      /* abaikan */
    }
  }, []);

  const panel = useMemo(() => buildPanel({ regionIds: [], ageBands: [], total: 1000, moments: [] }, 2026), []);
  const perRegion = useMemo(() => {
    const m: Record<string, number> = {};
    panel.personas.forEach((p) => (m[p.regionId] = (m[p.regionId] ?? 0) + 1));
    return m;
  }, [panel]);
  const maxShare = Math.max(...Object.values(perRegion));
  const mapFills = Object.fromEntries(
    REGIONS.map((r) => {
      const t = (perRegion[r.id] ?? 0) / maxShare;
      return [r.id, t > 0.6 ? '#B45309' : t > 0.2 ? '#E8A55A' : t > 0.05 ? '#F3CD95' : '#F8E3C2'];
    }),
  );
  const featured: Persona[] = useMemo(() => {
    const picks: Persona[] = [];
    const want = ['jawa', 'sumatra', 'sulawesi', 'papua'];
    want.forEach((rid, i) => {
      const p = panel.personas.filter((x) => x.regionId === rid)[i * 3];
      if (p) picks.push(p);
    });
    return picks;
  }, [panel]);
  const hovered = hover ? REGIONS.find((r) => r.id === hover) : null;

  return (
    <>
      {loading && <Loader onDone={done} />}
      <SiteNav active="home" />

      {/* HERO */}
      <header className="hero">
        <div className="hero-copy">
          <span className="eyebrow">{t('For small businesses and online sellers', 'Untuk UMKM dan seller online')}</span>
          <h1 className="hero-title">
            {t('Less guessing,', 'Biar nggak zonk,')}
            <br />
            <span className="hl">{t('more cashing.', 'tes dulu dong.')}</span>
          </h1>
          <p className="hero-sub">
            {t(
              'Test your photo, caption, and price on 1,000 shoppers from Aceh to Papua before real buyers ever see it.',
              'Uji foto, caption, dan harga ke 1.000 calon pembeli dari Aceh sampai Papua, sebelum dilihat pembeli beneran.'
            )}
          </p>
          <div className="hero-cta">
            <Link href="/uji" className="btn">
              {t('Test my content', 'Tes kontenku')}
              <Arrow />
            </Link>
            <a href="#cara" className="btn ghost">
              {t('See how it works', 'Lihat cara kerjanya')}
            </a>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-crowd">
            {Array.from({ length: 48 }, (_, i) => (
              <span key={i} className="hp" style={{ animationDelay: `${(i * 137) % 2400}ms`, ['--c' as string]: HERO_COLORS[(i * 5) % HERO_COLORS.length] }}>
                <i />
                <b />
              </span>
            ))}
          </div>
          {HERO_BUBBLES.map((b, i) => (
            <div key={i} className={`hero-bubble ${b.side}`} style={{ animationDelay: `${i * 0.9 + 0.4}s`, top: `${14 + i * 30}%` }}>
              <p>&ldquo;{t(b.en, b.id)}&rdquo;</p>
              <span>{b.who}</span>
            </div>
          ))}
        </div>
      </header>

      <div className="stats4">
        {[
          { n: 1000, k: t('synthetic shoppers', 'warga sintetis') },
          { n: 38, k: t('provinces', 'provinsi') },
          { n: 12, k: t('market simulators', 'simulator pasar') },
          { n: 300, k: t('bootstrap resamples per test', 'resampling bootstrap per tes') },
        ].map((x) => (
          <div key={x.k}>
            <strong>
              <CountUp to={x.n} format={(v) => num(v)} />
            </strong>
            <span>{x.k}</span>
          </div>
        ))}
      </div>

      <section className="n1000" aria-labelledby="n1000-h">
        <div>
          <h2 id="n1000-h">{t('Why 1,000 shoppers, not all 284 million?', 'Kenapa 1.000 warga, bukan seluruh 284 juta penduduk?')}</h2>
          <p>
            {t(
              'Like national surveys and quick counts, Testimoney uses a representative sample. Each synthetic shopper stands for about 285,000 people of the same region and age group, so the panel mirrors the national mix. With 1,000 respondents the margin of error is about ±3.1% at 95% confidence; raising it to 5,000 only narrows it to ±1.4% while computing cost grows fivefold. The panel can be raised to 5,000 in the app.',
              'Sama seperti survei nasional dan quick count, Testimoney memakai sampel yang representatif. Setiap warga sintetis mewakili sekitar 285 ribu penduduk dengan wilayah dan kelompok usia yang sama, sehingga komposisi panel mengikuti komposisi nasional. Dengan 1.000 responden, margin of error sekitar ±3,1% pada tingkat kepercayaan 95%. Menaikkan ke 5.000 hanya mempersempitnya menjadi ±1,4%, sementara biaya komputasi naik lima kali lipat. Jumlah panel tetap bisa dinaikkan sampai 5.000 di aplikasi.'
            )}
          </p>
          <span className="small">{t('Formula: e = 1.96 × √(0.25 / n). Reference: Lohr (2021), Sampling: Design and Analysis.', 'Rumus: e = 1,96 × √(0,25 / n). Rujukan: Lohr (2021), Sampling: Design and Analysis.')}</span>
        </div>
        <div className="moe" role="table" aria-label={t('Margin of error by panel size', 'Margin of error menurut jumlah panel')}>
          {[
            [200, 6.9],
            [1000, 3.1],
            [5000, 1.4],
          ].map(([n, e]) => (
            <div key={n} role="row" className={n === 1000 ? 'on' : ''}>
              <span role="cell">{num(n)} {t('shoppers', 'warga')}</span>
              <span role="cell" className="moe-bar">
                <i style={{ width: `${(e / 6.9) * 100}%` }} />
              </span>
              <strong role="cell">±{num(e, 1)}%</strong>
            </div>
          ))}
        </div>
      </section>

      {/* MASALAH */}
      <section id="masalah" className="lsec band-white">
        <span className="eyebrow">{t('The seller struggle', 'Drama seller')}</span>
        <h2 className="lh2">{t('Posted. Waited. Then… nothing.', 'Udah posting, udah nunggu, terus… sepi.')}</h2>
        <p className="lsub">
          {t(
            'The product is rarely the problem. Sellers have no quick, cheap way to know what will sell before it goes out to the market.',
            'Masalahnya jarang di produk. Seller nggak punya cara cepat dan murah buat tahu apa yang bakal laku sebelum dilempar ke pasar.'
          )}
        </p>
        <div className="prob-grid">
          <ol className="roots">
            {ROOTS.map((r, i) => (
              <li key={i}>
                <span className="root-n">0{i + 1}</span>
                <div>
                  <strong>{t(r.en[0], r.id[0])}</strong>
                  <p>{t(r.en[1], r.id[1])}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="duel-card">
            <div className="duel">
              <div className="post">
                <div className="post-img dark" role="img" aria-label={t('Dark photo', 'Foto gelap')}>
                  <JarArt dim />
                </div>
                <p>&ldquo;{t('Tasty sambal, please buy', 'Sambal enak, beli ya kak')}&rdquo;</p>
                <span className="post-meta bad">{t('0 sold · 2 weeks of waiting', '0 terjual · 2 minggu nunggu')}</span>
              </div>
              <div className="duel-vs">vs</div>
              <div className="post">
                <div className="post-img bright" role="img" aria-label={t('Bright close-up photo', 'Foto terang, close-up')}>
                  <JarArt />
                </div>
                <p>&ldquo;{t('3 spoons, a whole pot of rice gone', '3 sendok, nasi sebakul habis')}&rdquo;</p>
                <span className="post-meta good">{t('48 sold · same product', '48 terjual · produk sama')}</span>
              </div>
            </div>
            <p className="small" style={{ textAlign: 'center' }}>
              {t('Illustration. Often the only difference is the photo and one sentence.', 'Ilustrasi. Bedanya sering cuma di foto dan satu kalimat.')}
            </p>
          </div>
        </div>
        <div className="statline">
          <strong>{t('25 million', '25 juta')}</strong>
          <span>
            {t('MSMEs are already selling online, all competing for the same screen.', 'UMKM sudah masuk e-commerce, semuanya rebutan perhatian di layar yang sama.')}
          </span>
          <span className="small">{t('Ministry of MSMEs, 2025', 'Kementerian UMKM, 2025')}</span>
        </div>
      </section>

      {/* KENAPA TESTIMONEY */}
      <section id="kenapa" className="lsec band-sand">
        <span className="eyebrow">{t('Why Testimoney', 'Kenapa Testimoney')}</span>
        <h2 className="lh2">{t('Test in a simulated market before the real one.', 'Uji di pasar simulasi, sebelum ke pasar beneran.')}</h2>
        <div className="why">
          <div className="why-row why-head">
            <span />
            <span>{t('The usual way', 'Cara biasa')}</span>
            <span>Testimoney</span>
          </div>
          {WHY.map((w, i) => (
            <div key={i} className="why-row">
              <span className="why-k">{t(w.k[0], w.k[1])}</span>
              <span className="why-old">{t(w.old[0], w.old[1])}</span>
              <span className="why-new">{t(w.neu[0], w.neu[1])}</span>
            </div>
          ))}
        </div>
      </section>

      {/* WARGA SINTETIS */}
      <section id="warga" className="lsec band-white">
        <span className="eyebrow">{t('Meet them', 'Kenalan dulu')}</span>
        <h2 className="lh2">{t('Synthetic shoppers. Real data.', 'Ini warga kami. Orangnya nggak nyata, datanya nyata.')}</h2>
        <p className="lsub">
          {t(
            'Each shopper has an age, city, and income level. The panel composition follows BPS data, and a language model simulates each response. Tap a card to see a profile.',
            'Tiap pembeli punya umur, kota, sama isi dompet sendiri. Komposisinya ngikutin data BPS, lalu AI yang memerankan mereka. Klik kartunya buat kenalan lebih jauh.'
          )}
        </p>
        <div className="persona-grid">
          {featured.map((p, i) => {
            const r = REGIONS.find((x) => x.id === p.regionId)!;
            return (
              <button key={p.id} className={`pcard ${flipped === i ? 'flip' : ''}`} onClick={() => setFlipped(flipped === i ? null : i)}>
                <div className="pcard-in">
                  <div className="pcard-face">
                    <Portrait p={p} size={64} />
                    <strong>
                      {p.name}, {p.age}
                    </strong>
                    <span>
                      {occLabel(p.occupation)} · {p.city}
                    </span>
                    <span className="tag">{regionName(r)}</span>
                  </div>
                  <div className="pcard-face back">
                    <dl>
                      <dt>{t('Income', 'Pendapatan')}</dt>
                      <dd style={{ textTransform: 'capitalize' }}>{tierLabel(p.incomeTier)}</dd>
                      <dt>{t('Spending/capita', 'Belanja/kapita')}</dt>
                      <dd>
                        {formatRupiah(r.spendingPerCapita)}/{t('mo', 'bln')}
                      </dd>
                      <dt>{t('Habits', 'Kebiasaan')}</dt>
                      <dd>{flavorOf(r)}</dd>
                    </dl>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        <div className="voices" aria-live="polite">
          <button className="vbtn" aria-label={t('Previous', 'Sebelumnya')} onClick={() => setVoice((voice + VOICES.length - 1) % VOICES.length)}>
            ←
          </button>
          <div className="voice-track">
            {VOICES.map((v, i) => {
              const off = (i - voice + VOICES.length) % VOICES.length;
              return (
                <figure key={i} className={`voice ${off === 0 ? 'on' : ''}`} style={{ ['--o' as string]: off }} aria-hidden={off > 2}>
                  <blockquote>&ldquo;{t(v.en, v.id)}&rdquo;</blockquote>
                  <figcaption>{v.who}</figcaption>
                </figure>
              );
            })}
          </div>
          <button className="vbtn" aria-label={t('Next', 'Berikutnya')} onClick={() => setVoice((voice + 1) % VOICES.length)}>
            →
          </button>
        </div>
        <div className="sources">
          <span>{t('Data sources:', 'Sumber data:')}</span>
          <span className="src">{t('BPS · Population by age & sex 2026', 'BPS · Penduduk menurut umur & jenis kelamin 2026')}</span>
          <span className="src">{t('BPS · Susenas spending by province', 'BPS · Susenas pengeluaran per provinsi')}</span>
          <span className="src">{t('BPS · E-Commerce Statistics', 'BPS · Statistik E-Commerce')}</span>
          <span className="src">{t('APJII · Internet Survey 2025', 'APJII · Survei Internet 2025')}</span>
          <Link href="/crowd" className="btn ghost sm" style={{ marginLeft: 'auto' }}>
            {t('Meet the crowd', 'Kenalan sama warga')}
          </Link>
        </div>
      </section>

      {/* SEBARAN */}
      <section id="sebaran" className="lsec band-sand">
        <span className="eyebrow">{t('Shopper map', 'Peta pembeli')}</span>
        <h2 className="lh2">{t('From Aceh to Papua, everyone gets a vote.', 'Dari Aceh sampai Papua, semua ikut nilai.')}</h2>
        <p className="lsub">
          {t('Most live in Java, just like real life. Hover over the map to peek inside.', 'Paling banyak dari Jawa, sama kayak dunia nyata. Arahkan kursor ke peta buat intip isinya.')}
        </p>
        <div className="row" style={{ marginTop: 20 }}>
          <div className="card" style={{ flex: '999 1 560px', minWidth: 0, justifyContent: 'center' }}>
            <IndonesiaMap fills={mapFills} onHover={(h) => setHover(h?.region ?? null)} ariaLabel={t('Map of the shopper panel by region', 'Peta sebaran panel pembeli per wilayah')} />
            <div className="legend">
              <span><span className="sw" style={{ background: '#B45309' }} />{t('Most', 'Paling banyak')}</span>
              <span><span className="sw" style={{ background: '#E8A55A' }} /></span>
              <span><span className="sw" style={{ background: '#F3CD95' }} /></span>
              <span><span className="sw" style={{ background: '#F8E3C2' }} />{t('Fewest', 'Paling sedikit')}</span>
            </div>
          </div>
          <aside className="side">
            <div className="card dark" style={{ minHeight: 118 }}>
              {hovered ? (
                <>
                  <span className="small" style={{ color: '#D6D3D1', fontWeight: 700 }}>
                    {hovered.provinces.length} {t('provinces', 'provinsi')}
                  </span>
                  <strong style={{ fontSize: 26 }}>{regionName(hovered)}</strong>
                  <span style={{ color: '#E7E5E4', fontSize: 14 }}>
                    {t(
                      `${perRegion[hovered.id] ?? 0} of 1,000 shoppers · ~${regionPopulation(hovered).toFixed(0)} million people · spends ${formatRupiah(hovered.spendingPerCapita)}/mo`,
                      `${perRegion[hovered.id] ?? 0} dari 1.000 pembeli · ±${regionPopulation(hovered).toFixed(0)} juta penduduk · belanja ${formatRupiah(hovered.spendingPerCapita)}/bln`
                    )}
                  </span>
                </>
              ) : (
                <>
                  <strong style={{ fontSize: 22 }}>{t('Hover over the map', 'Coba arahkan ke peta')}</strong>
                  <span style={{ color: '#E7E5E4', fontSize: 14 }}>{t('to see who is in the panel.', 'biar kelihatan siapa aja yang ikut menilai.')}</span>
                </>
              )}
            </div>
            <div className="card rlist">
              {REGIONS.map((r) => (
                <div key={r.id} className="rrow" onMouseEnter={() => setHover(r.id)} onMouseLeave={() => setHover(null)}>
                  <span>{regionName(r)}</span>
                  <strong>{perRegion[r.id] ?? 0}</strong>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </section>

      {/* CARA KERJA */}
      <section id="cara" className="lsec band-white" style={{ paddingBottom: 40 }}>
        <span className="eyebrow">{t('How it works', 'Cara main')}</span>
        <h2 className="lh2">{t('Follow Bu Rini. Done before your coffee gets cold.', 'Ikutin cerita Bu Rini. Kelar sebelum kopimu dingin.')}</h2>
        <p className="lsub">{t('Keep scrolling. Each step slides over the last.', 'Terus scroll. Tiap langkah bakal menimpa langkah sebelumnya.')}</p>
      </section>
      <WipeStory />

      {/* CRITIC */}
      <section className="lsec band-sand">
        <span className="eyebrow">{t('Critic Agent', 'Agen Kritik')}</span>
        <h2 className="lh2">{t('From feedback to a better version.', 'Nggak cuma nilai. Dia juga benerin.')}</h2>
        <p className="lsub">
          {t(
            'After the crowd votes, the Critic reads every comment, flags risky claims, and writes a stronger Version C. One click to retest.',
            'Setelah warga menilai, Agen Kritik baca semua komentar, cek klaim yang berisiko, lalu nulis Versi C yang lebih kuat. Satu klik buat tes ulang.'
          )}
        </p>
        <Link href="/critic" className="btn ghost" style={{ marginTop: 20 }}>
          {t('See the Critic', 'Lihat Agen Kritik')}
        </Link>
      </section>

      {/* JUJUR */}
      <section id="jujur" className="lsec band-white">
        <span className="eyebrow">{t('Honest talk', 'Jujur-jujuran')}</span>
        <h2 className="lh2">{t('A simulation, with stated uncertainty.', 'Ini simulasi, bukan dukun.')}</h2>
        <div className="grid3" style={{ marginTop: 24 }}>
          <div className="card">
            <h3 className="h2">{t('We tell you how sure the result is', 'Kami kasih tahu seberapa pasti hasilnya')}</h3>
            <p className="small" style={{ fontSize: 14, lineHeight: 1.5 }}>
              {t('Every test is rerun 300 times on random samples. If the gap between versions is small, we flag the result as not conclusive.', 'Setiap tes diulang 300 kali dengan sampel acak. Kalau selisih antarversi kecil, hasilnya kami tandai belum meyakinkan.')}
            </p>
          </div>
          <div className="card">
            <h3 className="h2">{t('Learns from sales data', 'Belajar dari data penjualan')}</h3>
            <p className="small" style={{ fontSize: 14, lineHeight: 1.5 }}>
              {t('Connect your store sales data and the simulation learns from your own buyers.', 'Jika data penjualan toko dihubungkan, simulasi menyesuaikan diri dengan perilaku pembelimu sendiri.')}
            </p>
          </div>
          <div className="card">
            <h3 className="h2">{t('Verifiable data', 'Data dapat diverifikasi')}</h3>
            <p className="small" style={{ fontSize: 14, lineHeight: 1.5 }}>
              {t(
                'The shopper mix comes from BPS tables, not guesswork. Current data status: provisional estimates.',
                `Komposisi pembeli disusun dari tabel BPS. Status data saat ini: ${META.status.toLowerCase()}.`
              )}
            </p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="lcta">
        <h2>
          {t('Your guess is not', 'Jangan cuma tanya pacar,')}
          <br />
          {t('the market’s yes.', 'tanya juga pasar.')}
        </h2>
        <Link href="/uji" className="btn" style={{ background: '#F59E0B', borderColor: '#F59E0B', color: '#1C1917' }}>
          {t('Test my content now', 'Tes kontenku sekarang')}
          <Arrow />
        </Link>
        <span>{t('Free. No sign-up.', 'Gratis. Nggak perlu daftar.')}</span>
      </section>

      <SiteFooter />
    </>
  );
}

function Arrow() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}



/** Cartoon sambal jar for the dark-vs-bright illustration. */
function JarArt({ dim = false }: { dim?: boolean }) {
  return (
    <svg viewBox="0 0 200 150" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="200" height="150" fill={dim ? '#57534E' : '#FDE68A'} />
      {!dim && <circle cx="160" cy="20" r="60" fill="#FCD34D" />}
      {!dim && (
        <g>
          <ellipse cx="62" cy="128" rx="58" ry="14" fill="#E7E5E4" />
          <ellipse cx="62" cy="121" rx="56" ry="14" fill="#fff" />
          <path d="M18 121 Q28 82 62 80 Q96 82 106 121Z" fill="#FAFAF9" />
          <path d="M50 88 Q62 82 76 90 Q76 99 62 99 Q50 98 50 88Z" fill="#B91C1C" />
        </g>
      )}
      <g transform={dim ? 'translate(78 38) scale(0.55)' : 'translate(108 22) scale(0.82) rotate(-6 40 60)'} opacity={dim ? 0.55 : 1}>
        <rect x="8" y="0" width="64" height="20" rx="5" fill="#7C2D12" />
        <path d="M0 26 Q0 20 8 20 H72 Q80 20 80 26 V108 Q80 120 68 120 H12 Q0 120 0 108Z" fill="#B91C1C" />
        <path d="M6 30 L14 30 L18 108 L10 112Z" fill="#fff" opacity="0.2" />
        <rect x="8" y="52" width="64" height="36" rx="6" fill="#FFF7ED" />
        <text x="40" y="68" textAnchor="middle" fontSize="11" fontWeight="800" fill="#7C2D12">SAMBAL</text>
        <text x="40" y="81" textAnchor="middle" fontSize="9" fontWeight="700" fill="#B91C1C">BAWANG</text>
      </g>
      {dim && <rect width="200" height="150" fill="#1C1917" opacity="0.35" />}
    </svg>
  );
}
