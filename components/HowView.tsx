'use client';

import Link from 'next/link';
import WipeStory from './WipeStory';
import SiteFooter from './SiteFooter';
import SiteNav from './SiteNav';
import { useT } from '@/lib/i18n';

type Status = 'live' | 'next' | 'roadmap';
type Layer = { name: string; desc: string; parts: { t: string; s: Status }[] };
const LAYERS_ID: Layer[] = [
  {
    name: 'Data Intelligence Layer',
    desc: 'Bahan baku warga dan konteks pasar.',
    parts: [
      { t: 'BPS & APJII: penduduk, pengeluaran, e-commerce, internet', s: 'live' },
      { t: 'Search trends', s: 'next' },
      { t: 'Media sosial & marketplace', s: 'roadmap' },
      { t: 'Data penjualan seller', s: 'roadmap' },
    ],
  },
  {
    name: 'Trend Radar',
    desc: 'Momen nyata yang mengubah perilaku belanja.',
    parts: [
      { t: 'Kalender momen: 12.12, gajian, Natal, musim hujan', s: 'live' },
      { t: 'Klasifikasi tren vs lonjakan viral (data Google Trends)', s: 'live' },
      { t: 'Simulasi permintaan musiman', s: 'live' },
      { t: 'Umpan tren otomatis per provinsi', s: 'roadmap' },
    ],
  },
  {
    name: 'Indonesian Consumer Digital Twin',
    desc: 'Populasi sintetis yang mewakili konsumen Indonesia.',
    parts: [
      { t: '7 wilayah, 38 provinsi, umur, gender, daya beli', s: 'live' },
      { t: 'Kabupaten/kota, kota vs desa', s: 'next' },
      { t: 'Preferensi kategori produk', s: 'roadmap' },
    ],
  },
  {
    name: 'Market Simulation Engine',
    desc: 'Tempat warga menilai, memilih, dan menyebarkan.',
    parts: [
      { t: 'Ad Testing: foto, pamflet, video', s: 'live' },
      { t: 'Packaging Intelligence', s: 'live' },
      { t: 'Crisis Simulator', s: 'live' },
      { t: 'Dynamic Pricing & break-even', s: 'live' },
      { t: 'Competitor War', s: 'live' },
      { t: 'Cultural & Regional Intelligence (berbasis data)', s: 'live' },
      { t: 'Viral & Launch Simulation', s: 'live' },
    ],
  },
  {
    name: 'AI Business Decision Engine',
    desc: 'Mengubah hasil riset jadi keputusan.',
    parts: [
      { t: 'Agen Kritik + Versi C otomatis', s: 'live' },
      { t: 'Cek klaim berisiko', s: 'live' },
      { t: 'Autopilot: rekomendasi kanal & anggaran iklan', s: 'live' },
      { t: 'Product-Market Fit Finder', s: 'live' },
    ],
  },
];
const LAYERS_EN: Layer[] = [
  {
    name: 'Data Intelligence Layer',
    desc: 'Raw material for the crowd and market context.',
    parts: [
      { t: 'BPS & APJII: population, spending, e-commerce, internet', s: 'live' },
      { t: 'Search trends', s: 'next' },
      { t: 'Social media & marketplaces', s: 'roadmap' },
      { t: 'Seller sales data', s: 'roadmap' },
    ],
  },
  {
    name: 'Trend Radar',
    desc: 'Real moments that change shopping behavior.',
    parts: [
      { t: 'Moment calendar: 12.12, payday, Christmas, rainy season', s: 'live' },
      { t: 'Trend vs viral-spike classifier (Google Trends data)', s: 'live' },
      { t: 'Seasonal demand simulation', s: 'live' },
      { t: 'Automatic trend feeds per province', s: 'roadmap' },
    ],
  },
  {
    name: 'Indonesian Consumer Digital Twin',
    desc: 'A synthetic population that represents Indonesian consumers.',
    parts: [
      { t: '7 regions, 38 provinces, age, gender, purchasing power', s: 'live' },
      { t: 'Regency/city, urban vs rural', s: 'next' },
      { t: 'Product category preferences', s: 'roadmap' },
    ],
  },
  {
    name: 'Market Simulation Engine',
    desc: 'Where shoppers judge, choose, and spread the word.',
    parts: [
      { t: 'Ad Testing: photos, flyers, videos', s: 'live' },
      { t: 'Packaging Intelligence', s: 'live' },
      { t: 'Crisis Simulator', s: 'live' },
      { t: 'Dynamic Pricing & break-even', s: 'live' },
      { t: 'Competitor War', s: 'live' },
      { t: 'Cultural & Regional Intelligence (data-based)', s: 'live' },
      { t: 'Viral & Launch Simulation', s: 'live' },
    ],
  },
  {
    name: 'AI Business Decision Engine',
    desc: 'Turns research into decisions.',
    parts: [
      { t: 'Critic Agent + automatic Version C', s: 'live' },
      { t: 'Risky claim checks', s: 'live' },
      { t: 'Autopilot: channel & ad budget recommendations', s: 'live' },
      { t: 'Product-Market Fit Finder', s: 'live' },
    ],
  },
];
const LABEL: Record<Status, [string, string]> = { live: ['Live', 'Sudah jalan'], next: ['Next', 'Berikutnya'], roadmap: ['Roadmap', 'Rencana'] };

export default function HowView() {
  const { t, lang } = useT();
  const LAYERS = lang === 'id' ? LAYERS_ID : LAYERS_EN;
  return (
    <>
      <SiteNav active="how" />
      <section className="lsec" style={{ paddingTop: 40 }}>
        <span className="eyebrow">{t('How it works', 'Cara kerja')}</span>
        <h1 className="lh2">{t("Follow Bu Rini's story, from confused to confident.", 'Ikutin cerita Bu Rini, dari bingung sampai yakin.')}</h1>
        <p className="lsub">{t('Keep scrolling. Each step slides over the last.', 'Terus scroll. Tiap langkah bakal menimpa langkah sebelumnya.')}</p>
      </section>
      <WipeStory />

      <section className="lsec alt">
        <span className="eyebrow">{t('Behind the scenes', 'Di balik layar')}</span>
        <h2 className="lh2">{t('The five layers of Testimoney.', 'Lima lapis mesin Testimoney.')}</h2>
        <p className="lsub">{t('Green items already run in this prototype. The rest are in progress or on the roadmap.', 'Yang hijau sudah jalan di prototipe ini. Sisanya sedang dikerjakan atau ada di peta jalan.')}</p>
        <div className="arch">
          {LAYERS.map((l, i) => (
            <div key={l.name} className="arch-layer">
              <div className="arch-head">
                <span className="arch-n">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3 className="h2">{l.name}</h3>
                  <span className="small">{l.desc}</span>
                </div>
              </div>
              <div className="arch-parts">
                {l.parts.map((p) => (
                  <span key={p.t} className={`arch-part ${p.s}`}>
                    <b>{t(LABEL[p.s][0], LABEL[p.s][1])}</b>
                    {p.t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="lsec">
        <span className="eyebrow">{t('Honest talk', 'Jujur-jujuran')}</span>
        <h2 className="lh2">{t('A simulation, with stated uncertainty.', 'Ini simulasi, bukan dukun.')}</h2>
        <div className="grid3" style={{ marginTop: 24 }}>
          <div className="card">
            <h3 className="h2">{t('We tell you how sure the result is', 'Kami kasih tahu seberapa pasti hasilnya')}</h3>
            <p className="small" style={{ fontSize: 14, lineHeight: 1.5 }}>
              {t('Every test is rerun 300 times on random samples. If the winner keeps changing, we flag the result as not conclusive.', 'Setiap tes diulang 300 kali dengan sampel acak. Kalau pemenangnya sering berganti, hasilnya kami tandai belum meyakinkan.')}
            </p>
          </div>
          <div className="card">
            <h3 className="h2">{t('Privacy by design', 'Privasi dari awal')}</h3>
            <p className="small" style={{ fontSize: 14, lineHeight: 1.5 }}>
              {t('No personal data from real people. Every shopper is built from aggregate BPS data.', 'Nggak ada data pribadi orang sungguhan. Semua warga dibuat dari data agregat BPS.')}
            </p>
          </div>
          <div className="card">
            <h3 className="h2">{t('Culture without stereotypes', 'Budaya tanpa stereotip')}</h3>
            <p className="small" style={{ fontSize: 14, lineHeight: 1.5 }}>
              {t('Regional differences must rest on accountable data, not assumptions.', 'Perbedaan antardaerah harus berbasis data yang bisa dipertanggungjawabkan, bukan anggapan.')}
            </p>
          </div>
        </div>
        <div style={{ textAlign: 'center', marginTop: 36 }}>
          <Link href="/uji" className="btn">
            {t('Test my content', 'Tes kontenku')}
          </Link>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
