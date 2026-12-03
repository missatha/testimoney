'use client';

import { useEffect, useRef, useState } from 'react';

/** Cerita 5 langkah Bu Rini (seller fiktif). Kartu kanan menempel dan berganti saat di-scroll. */
const STEPS = [
  {
    tag: 'Upload',
    title: 'Bu Rini bingung pilih caption',
    body: 'Bu Rini jualan sambal bawang di Bandung. Dia punya dua caption dan dua harga, tapi nggak tahu mana yang bakal laku. Dia upload dua-duanya, bisa foto, pamflet, atau video.',
    stamp: 'Siap dites',
  },
  {
    tag: 'Arena',
    title: '1.000 warga ikut menilai',
    body: 'Warga dari Aceh sampai Papua lihat kontennya, lengkap dengan momen hari ini: menjelang 12.12, tanggal tua. Ada yang klik, ada yang scroll lewat, ada yang checkout.',
    stamp: 'Dinilai 1.000 warga',
  },
  {
    tag: 'Results',
    title: 'Versi B menang 2,1×',
    body: 'Ketahuan juga kenapa: caption B bikin orang kebayang rasanya. Tapi di Sulawesi, versi A justru lebih disukai.',
    stamp: 'Pemenang: B',
  },
  {
    tag: 'Critic',
    title: 'Si Critic turun tangan',
    body: 'Agen Critic baca semua komentar, cek klaim yang berisiko, kasih catatan jujur, lalu langsung nulis versi baru: Versi C.',
    stamp: 'Direvisi Critic',
  },
  {
    tag: 'Retest',
    title: 'Versi C naik lagi 1,6×',
    body: 'Bu Rini tes ulang. Versi C menang di hampir semua daerah. Baru sekarang dia keluar duit buat iklan, dan duitnya nggak nyasar.',
    stamp: 'Lolos uji · siap iklan',
  },
];

export default function HowStory() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
        });
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    refs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, []);

  return (
    <div className="story">
      <div className="story-steps">
        {STEPS.map((s, i) => (
          <div key={s.tag} ref={(el) => { refs.current[i] = el; }} data-i={i} className={`story-step ${active === i ? 'on' : ''}`}>
            <span className="step-num">
              {String(i + 1).padStart(2, '0')}
              <small> / 05 · {s.tag}</small>
            </span>
            <h3 className="lh3">{s.title}</h3>
            <p className="lsub" style={{ margin: 0 }}>
              {s.body}
            </p>
          </div>
        ))}
      </div>
      <div className="story-stick">
        <div className="story-card" key={active}>
          <StoryCard i={active} />
          <span className="stamp">{STEPS[active].stamp}</span>
        </div>
        <div className="story-dots" aria-hidden="true">
          {STEPS.map((_, i) => (
            <span key={i} className={i === active ? 'on' : ''} />
          ))}
        </div>
      </div>
    </div>
  );
}

function StoryCard({ i }: { i: number }) {
  if (i === 0)
    return (
      <>
        <div className="sc-label">KARTU UJI · NO. 012</div>
        <Row k="Produk" v="Sambal bawang 150 g" />
        <Row k={<span style={{ color: '#1E3A8A' }}>Versi A</span>} v={'"Pedasnya nampol!" · Rp25.000'} />
        <Row k={<span style={{ color: '#92400E' }}>Versi B</span>} v={'"Nasi sebakul habis" · Rp29.000'} />
        <Row k="Target" v="Seluruh Indonesia · 18–34" />
        <Row k="Seller" v={<span className="sign">Rini</span>} />
      </>
    );
  if (i === 1)
    return (
      <>
        <div className="sc-label">ARENA · LIVE</div>
        <div className="sc-crowd">
          {Array.from({ length: 36 }, (_, k) => (
            <span key={k} style={{ background: ['#1E3A8A', '#F59E0B', '#F59E0B', '#D6D3D1'][(k * 3) % 4], animationDelay: `${k * 40}ms` }} />
          ))}
        </div>
        <div className="sc-quote">
          &ldquo;29 ribu? Gajian masih 5 hari lagi…&rdquo; <span>Rina, Surabaya</span>
        </div>
        <div className="sc-quote">
          &ldquo;Fotonya gelap, aku skip.&rdquo; <span>Dimas, Medan</span>
        </div>
      </>
    );
  if (i === 2)
    return (
      <>
        <div className="sc-label">HASIL</div>
        <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: '-0.02em' }}>
          2,1× <span style={{ fontSize: 18 }}>lebih laku</span>
        </div>
        <Bar label="Beli B" w={87} c="#F59E0B" v="8,7%" />
        <Bar label="Beli A" w={41} c="#93A5D9" v="4,1%" />
        <Row k="Jawa" v={<span style={{ color: '#92400E', fontWeight: 700 }}>B menang</span>} />
        <Row k="Sulawesi" v={<span style={{ color: '#1E3A8A', fontWeight: 700 }}>A menang</span>} />
      </>
    );
  if (i === 3)
    return (
      <>
        <div className="sc-label">CATATAN CRITIC</div>
        <ol className="sc-notes">
          <li>Fotomu gelap, 40% Gen Z langsung skip.</li>
          <li>&ldquo;Nasi sebakul habis&rdquo; itu kuat, pertahankan.</li>
          <li>Rp29 rb kemahalan buat luar Jawa, coba Rp27 rb.</li>
        </ol>
        <div className="sc-c">
          <strong>Versi C (baru)</strong>
          &ldquo;3 sendok, nasi sebakul habis. Tanpa pengawet, pedasnya nampol.&rdquo; · Rp27.000 · foto close-up terang
        </div>
      </>
    );
  return (
    <>
      <div className="sc-label">PERBANDINGAN</div>
      <Bar label="Versi A" w={41} c="#93A5D9" v="4,1%" />
      <Bar label="Versi B" w={62} c="#F59E0B" v="8,7%" />
      <Bar label="Versi C" w={100} c="#BE185D" v="13,9%" />
      <span className="small">Angka contoh untuk cerita.</span>
    </>
  );
}

function Row({ k, v }: { k: React.ReactNode; v: React.ReactNode }) {
  return (
    <div className="sc-row">
      <span>{k}</span>
      <span>{v}</span>
    </div>
  );
}

function Bar({ label, w, c, v }: { label: string; w: number; c: string; v: string }) {
  return (
    <div className="bar">
      <span style={{ width: 64 }}>{label}</span>
      <div className="track light">
        <div className="fill" style={{ width: `${w}%`, background: c }} />
      </div>
      <span style={{ width: 48, textAlign: 'right' }}>{v}</span>
    </div>
  );
}
