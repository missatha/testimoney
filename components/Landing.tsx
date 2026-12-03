'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { META, REGIONS, formatRupiah, regionPopulation } from '@/lib/data';
import { buildPanel } from '@/lib/personas';
import type { Persona } from '@/lib/types';
import { Portrait } from './Faces';
import HowStory from './HowStory';
import IndonesiaMap from './IndonesiaMap';
import Loader from './Loader';
import SiteFooter from './SiteFooter';
import SiteNav from './SiteNav';

const HERO_COLORS = ['#1E3A8A', '#F59E0B', '#D6D3D1', '#F59E0B', '#1E3A8A', '#F59E0B', '#D6D3D1', '#F59E0B'];
const HERO_BUBBLES = [
  { text: 'Fotonya bikin ngiler, checkout ah.', who: 'Putri, 19 · Bandung', side: 'left' },
  { text: 'Rp29 ribu? Masih masuk akal.', who: 'Rina, 31 · Surabaya', side: 'right' },
  { text: 'Lewat dulu, ongkir ke sini mahal.', who: 'Yohanes, 38 · Jayapura', side: 'left' },
];


export default function Landing() {
  const [loading, setLoading] = useState(true);
  const [hover, setHover] = useState<string | null>(null);
  const [flipped, setFlipped] = useState<number | null>(null);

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
          <span className="eyebrow">Buat seller yang capek nebak</span>
          <h1 className="hero-title">
            Jangan nebak.
            <br />
            Tanya dulu <span className="hl">1.000 pembeli.</span>
          </h1>
          <p className="hero-sub">
            Upload foto, caption, sama harga. Ribuan pembeli &ldquo;jadi-jadian&rdquo; dari Aceh sampai Papua kasih penilaian jujur,
            sebelum kamu keluar duit buat iklan.
          </p>
          <div className="hero-cta">
            <Link href="/uji" className="btn">
              Test my content
              <Arrow />
            </Link>
            <a href="#cara" className="btn ghost">
              See how it works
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
              <p>&ldquo;{b.text}&rdquo;</p>
              <span>{b.who}</span>
            </div>
          ))}
        </div>
      </header>

      {/* MASALAH */}
      <section id="masalah" className="lsec">
        <span className="eyebrow">Drama seller</span>
        <h2 className="lh2">Posting, bakar iklan, terus… sepi.</h2>
        <p className="lsub">
          Foto yang mana? Caption apa? Harga berapa? Biasanya diputusin pakai feeling. Kalau feeling-nya meleset, saldo iklan yang
          jadi korban.
        </p>
        <div className="grid3" style={{ marginTop: 24 }}>
          <Stat big="25 juta" label="UMKM udah jualan online. Saingannya banyak banget." src="Kementerian UMKM, Nov 2025" />
          <Stat big="s.d. 30%" label="omzet bisa kepotong biaya marketplace. Salah langkah dikit, tekor." src="Katadata, Mei 2026" />
          <Stat big="Berminggu-minggu" label="lamanya riset pasar cara lama. Keburu trennya lewat." src="Survei & focus group" />
        </div>
        <div className="duel">
          <div className="post">
            <div className="post-img" style={{ background: '#E8EDF7' }}>Foto gelap</div>
            <p>&ldquo;Sambal enak, beli ya kak&rdquo;</p>
            <span className="post-meta bad">0 terjual · iklan Rp500 rb habis</span>
          </div>
          <div className="duel-vs">vs</div>
          <div className="post">
            <div className="post-img" style={{ background: '#FDF0D9' }}>Foto terang, close-up</div>
            <p>&ldquo;3 sendok, nasi sebakul habis&rdquo;</p>
            <span className="post-meta good">48 terjual · iklan sama</span>
          </div>
        </div>
        <p className="small" style={{ textAlign: 'center' }}>Ilustrasi. Bedanya sering cuma di foto dan satu kalimat.</p>
        <blockquote className="quote">Lebih baik ditolak 1.000 pembeli palsu daripada 1 pembeli asli.</blockquote>
      </section>

      {/* WARGA SINTETIS */}
      <section id="warga" className="lsec alt">
        <span className="eyebrow">Kenalan dulu</span>
        <h2 className="lh2">Ini warga kami. Orangnya nggak nyata, datanya nyata.</h2>
        <p className="lsub">
          Tiap pembeli punya umur, kota, sama isi dompet sendiri. Komposisinya ngikutin data BPS, lalu AI yang memerankan mereka.
          Klik kartunya buat kenalan lebih jauh.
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
                      {p.occupation} · {p.city}
                    </span>
                    <span className="tag">{r.name}</span>
                  </div>
                  <div className="pcard-face back">
                    <dl>
                      <dt>Pendapatan</dt>
                      <dd style={{ textTransform: 'capitalize' }}>{p.incomeTier}</dd>
                      <dt>Belanja/kapita</dt>
                      <dd>{formatRupiah(r.spendingPerCapita)}/bln</dd>
                      <dt>Kebiasaan</dt>
                      <dd>{r.flavor}</dd>
                    </dl>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
        <div className="sources">
          <span>Racikannya dari:</span>
          <span className="src">BPS · Penduduk menurut umur & jenis kelamin 2026</span>
          <span className="src">BPS · Susenas pengeluaran per provinsi</span>
          <span className="src">BPS · Statistik E-Commerce</span>
          <Link href="/crowd" className="btn ghost sm" style={{ marginLeft: 'auto' }}>
            Meet the crowd
          </Link>
        </div>
      </section>

      {/* SEBARAN */}
      <section id="sebaran" className="lsec">
        <span className="eyebrow">Peta pembeli</span>
        <h2 className="lh2">Dari Aceh sampai Papua, semua ikut nilai.</h2>
        <p className="lsub">Paling banyak dari Jawa, sama kayak dunia nyata. Arahkan kursor ke peta buat intip isinya.</p>
        <div className="row" style={{ marginTop: 20 }}>
          <div className="card" style={{ flex: '999 1 560px', minWidth: 0, alignSelf: 'flex-start' }}>
            <IndonesiaMap fills={mapFills} onHover={(h) => setHover(h?.region ?? null)} ariaLabel="Peta sebaran panel pembeli per wilayah" />
            <div className="legend">
              <span><span className="sw" style={{ background: '#B45309' }} />Paling banyak</span>
              <span><span className="sw" style={{ background: '#E8A55A' }} /></span>
              <span><span className="sw" style={{ background: '#F3CD95' }} /></span>
              <span><span className="sw" style={{ background: '#F8E3C2' }} />Paling sedikit</span>
            </div>
          </div>
          <aside className="side">
            <div className="card dark" style={{ minHeight: 150 }}>
              {hovered ? (
                <>
                  <span className="small" style={{ color: '#D6D3D1', fontWeight: 700 }}>
                    {hovered.provinces.length} provinsi
                  </span>
                  <strong style={{ fontSize: 26 }}>{hovered.name}</strong>
                  <span style={{ color: '#E7E5E4', fontSize: 14 }}>
                    {perRegion[hovered.id] ?? 0} dari 1.000 pembeli · ±{regionPopulation(hovered).toFixed(0)} juta penduduk ·
                    belanja {formatRupiah(hovered.spendingPerCapita)}/bln
                  </span>
                </>
              ) : (
                <>
                  <strong style={{ fontSize: 22 }}>Coba arahkan ke peta</strong>
                  <span style={{ color: '#E7E5E4', fontSize: 14 }}>biar kelihatan siapa aja yang ikut menilai.</span>
                </>
              )}
            </div>
            <div className="card">
              {REGIONS.map((r) => (
                <div key={r.id} className="rrow" onMouseEnter={() => setHover(r.id)} onMouseLeave={() => setHover(null)}>
                  <span>{r.name}</span>
                  <strong>{perRegion[r.id] ?? 0}</strong>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </section>

      {/* CARA KERJA */}
      <section id="cara" className="lsec alt">
        <span className="eyebrow">Cara main</span>
        <h2 className="lh2">Ikutin cerita Bu Rini. Kelar sebelum kopimu dingin.</h2>
        <p className="lsub">Scroll pelan-pelan, kartu di kanan ikut berubah.</p>
        <HowStory />
      </section>

      {/* CRITIC */}
      <section className="lsec">
        <span className="eyebrow">Critic Agent</span>
        <h2 className="lh2">Nggak cuma nilai. Dia juga benerin.</h2>
        <p className="lsub">
          Setelah warga menilai, Critic baca semua komentar, cek klaim yang berisiko, lalu nulis Versi C yang lebih kuat. Satu klik
          buat tes ulang.
        </p>
        <Link href="/critic" className="btn ghost" style={{ marginTop: 20 }}>
          See the Critic
        </Link>
      </section>

      {/* JUJUR */}
      <section id="jujur" className="lsec">
        <span className="eyebrow">Jujur-jujuran</span>
        <h2 className="lh2">Ini simulasi, bukan dukun.</h2>
        <div className="grid3" style={{ marginTop: 24 }}>
          <div className="card">
            <h3 className="h2">Ada skor yakin</h3>
            <p className="small" style={{ fontSize: 14, lineHeight: 1.5 }}>
              Tiap hasil dikasih tahu seberapa yakin kami. Kalau selisihnya tipis, kami bilang tipis.
            </p>
          </div>
          <div className="card">
            <h3 className="h2">Makin dipakai, makin pinter</h3>
            <p className="small" style={{ fontSize: 14, lineHeight: 1.5 }}>
              Sambungin data penjualan tokomu, simulasinya belajar dari pembelimu sendiri.
            </p>
          </div>
          <div className="card">
            <h3 className="h2">Datanya bisa dicek</h3>
            <p className="small" style={{ fontSize: 14, lineHeight: 1.5 }}>
              Komposisi pembeli dari tabel BPS, bukan ngarang. Status data sekarang: {META.status.toLowerCase()}.
            </p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="lcta">
        <h2>
          Boncos itu mahal.
          <br />
          Nanya 1.000 pembeli itu murah.
        </h2>
        <Link href="/uji" className="btn" style={{ background: '#F59E0B', borderColor: '#F59E0B', color: '#1C1917' }}>
          Test my content now
          <Arrow />
        </Link>
        <span>Gratis. Nggak perlu daftar.</span>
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

function Stat({ big, label, src }: { big: string; label: string; src: string }) {
  return (
    <div className="card">
      <strong style={{ fontSize: 36, letterSpacing: '-0.02em' }}>{big}</strong>
      <span style={{ fontSize: 15, lineHeight: 1.45 }}>{label}</span>
      <span className="small">Sumber: {src}</span>
    </div>
  );
}

