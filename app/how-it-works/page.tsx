import Link from 'next/link';
import HowStory from '@/components/HowStory';
import SiteFooter from '@/components/SiteFooter';
import SiteNav from '@/components/SiteNav';

export const metadata = { title: 'How it works · Testimoney' };

type Status = 'live' | 'next' | 'roadmap';
const LAYERS: { name: string; desc: string; parts: { t: string; s: Status }[] }[] = [
  {
    name: 'Data Intelligence Layer',
    desc: 'Bahan baku warga dan konteks pasar.',
    parts: [
      { t: 'BPS: penduduk, pengeluaran, e-commerce', s: 'live' },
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
      { t: 'Deteksi tren & siklus tren per daerah', s: 'roadmap' },
    ],
  },
  {
    name: 'Indonesian Consumer Digital Twin',
    desc: 'Populasi sintetis yang mewakili konsumen Indonesia.',
    parts: [
      { t: '7 wilayah, 34 provinsi, umur, gender, daya beli', s: 'live' },
      { t: 'Kabupaten/kota, kota vs desa', s: 'next' },
      { t: 'Preferensi kategori produk', s: 'roadmap' },
    ],
  },
  {
    name: 'Market Simulation Engine',
    desc: 'Tempat warga menilai, memilih, dan menyebarkan.',
    parts: [
      { t: 'Ad Testing: foto, pamflet, video', s: 'live' },
      { t: 'Dynamic Pricing & break-even', s: 'next' },
      { t: 'Competitor War', s: 'next' },
      { t: 'Cultural Intelligence', s: 'roadmap' },
      { t: 'Viral Simulation', s: 'roadmap' },
      { t: 'Launch Simulation', s: 'roadmap' },
    ],
  },
  {
    name: 'AI Business Decision Engine',
    desc: 'Mengubah hasil riset jadi keputusan.',
    parts: [
      { t: 'Critic Agent + Versi C otomatis', s: 'live' },
      { t: 'Cek klaim berisiko', s: 'live' },
      { t: 'Rekomendasi kanal & anggaran iklan', s: 'roadmap' },
    ],
  },
];
const LABEL: Record<Status, string> = { live: 'Live', next: 'Next', roadmap: 'Roadmap' };

export default function HowPage() {
  return (
    <>
      <SiteNav active="how" />
      <section className="lsec" style={{ paddingTop: 40 }}>
        <span className="eyebrow">How it works</span>
        <h1 className="lh2">Ikutin cerita Bu Rini, dari bingung sampai yakin.</h1>
        <p className="lsub">Scroll pelan-pelan. Kartu di kanan ikut berubah tiap langkah.</p>
        <HowStory />
      </section>

      <section className="lsec alt">
        <span className="eyebrow">Di balik layar</span>
        <h2 className="lh2">Lima lapis mesin Testimoney.</h2>
        <p className="lsub">Yang hijau sudah jalan di prototipe ini. Sisanya sedang dikerjakan atau ada di peta jalan.</p>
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
                    <b>{LABEL[p.s]}</b>
                    {p.t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="lsec">
        <span className="eyebrow">Jujur-jujuran</span>
        <h2 className="lh2">Ini simulasi, bukan dukun.</h2>
        <div className="grid3" style={{ marginTop: 24 }}>
          <div className="card">
            <h3 className="h2">Ada rentang keyakinan</h3>
            <p className="small" style={{ fontSize: 14, lineHeight: 1.5 }}>
              Tiap hasil diacak ulang 300 kali. Kalau pemenangnya sering berubah, kami bilang tipis.
            </p>
          </div>
          <div className="card">
            <h3 className="h2">Privasi dari awal</h3>
            <p className="small" style={{ fontSize: 14, lineHeight: 1.5 }}>
              Nggak ada data pribadi orang sungguhan. Semua warga diracik dari data agregat BPS.
            </p>
          </div>
          <div className="card">
            <h3 className="h2">Budaya tanpa stereotip</h3>
            <p className="small" style={{ fontSize: 14, lineHeight: 1.5 }}>
              Perbedaan antardaerah harus berbasis data yang bisa dipertanggungjawabkan, bukan anggapan.
            </p>
          </div>
        </div>
        <div style={{ textAlign: 'center', marginTop: 36 }}>
          <Link href="/uji" className="btn">
            Test my content
          </Link>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
