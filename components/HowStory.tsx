'use client';

import { useEffect, useRef, useState } from 'react';
import { useT } from '@/lib/i18n';

/** Cerita 5 langkah Bu Rini (seller fiktif). Kartu kanan menempel dan berganti saat di-scroll. */
export const STEPS_EN = [
  {
    tag: 'Upload',
    title: "Bu Rini can't pick a caption",
    body: "Bu Rini sells shallot sambal in Bandung. She has two captions and two prices, but doesn't know which will sell. She uploads both: photos, flyers, or videos all work.",
    stamp: 'Ready to test',
  },
  {
    tag: 'Arena',
    title: '1,000 shoppers weigh in',
    body: 'Shoppers from Aceh to Papua see the content in today\'s context: right before 12.12, end of the month. Some click, some scroll past, some check out.',
    stamp: 'Rated by 1,000 shoppers',
  },
  {
    tag: 'Results',
    title: 'Version B wins 2.1×',
    body: 'And we see why: caption B makes people imagine the taste. But in Sulawesi, version A is actually preferred.',
    stamp: 'Winner: B',
  },
  {
    tag: 'Critic',
    title: 'The Critic steps in',
    body: 'The Critic agent reads every comment, checks risky claims, gives honest notes, then writes a new version right away: Version C.',
    stamp: 'Revised by Critic',
  },
  {
    tag: 'Retest',
    title: 'Version C climbs another 1.6×',
    body: 'Bu Rini retests. Version C wins in almost every region. Only now does she post it and stock up, knowing which version works.',
    stamp: 'Passed · ready to post',
  },
];
export const STEPS_ID = [
  {
    tag: 'Unggah',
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
    tag: 'Hasil',
    title: 'Versi B menang 2,1×',
    body: 'Ketahuan juga kenapa: caption B bikin orang kebayang rasanya. Tapi di Sulawesi, versi A justru lebih disukai.',
    stamp: 'Pemenang: B',
  },
  {
    tag: 'Kritik',
    title: 'Agen Kritik turun tangan',
    body: 'Agen Kritik baca semua komentar, cek klaim yang berisiko, kasih catatan jujur, lalu langsung nulis versi baru: Versi C.',
    stamp: 'Direvisi Agen Kritik',
  },
  {
    tag: 'Uji ulang',
    title: 'Versi C naik lagi 1,6×',
    body: 'Bu Rini tes ulang. Versi C menang di hampir semua daerah. Baru sekarang dia posting dan tambah stok, karena sudah tahu versi mana yang kena.',
    stamp: 'Lolos uji · siap posting',
  },
];

export default function HowStory() {
  const { lang } = useT();
  const STEPS = lang === 'id' ? STEPS_ID : STEPS_EN;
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

export function StoryCard({ i }: { i: number }) {
  const { t } = useT();
  if (i === 0)
    return (
      <>
        <div className="sc-label">{t('TEST CARD · NO. 012', 'KARTU UJI · NO. 012')}</div>
        <Row k={t('Product', 'Produk')} v={t('Shallot sambal 150 g', 'Sambal bawang 150 g')} />
        <Row k={<span style={{ color: '#1E3A8A' }}>{t('Version A', 'Versi A')}</span>} v={t('"Seriously spicy!" · Rp25,000', '"Pedasnya nampol!" · Rp25.000')} />
        <Row k={<span style={{ color: '#92400E' }}>{t('Version B', 'Versi B')}</span>} v={t('"A whole pot of rice, gone" · Rp29,000', '"Nasi sebakul habis" · Rp29.000')} />
        <Row k="Target" v={t('All Indonesia · 18–34', 'Seluruh Indonesia · 18–34')} />
        <Row k="Seller" v={<span className="sign">Rini</span>} />
      </>
    );
  if (i === 1)
    return (
      <>
        <div className="sc-label">{t('ARENA · LIVE', 'ARENA · LANGSUNG')}</div>
        <div className="sc-crowd">
          {Array.from({ length: 36 }, (_, k) => (
            <span key={k} style={{ background: ['#1E3A8A', '#F59E0B', '#F59E0B', '#D6D3D1'][(k * 3) % 4], animationDelay: `${k * 40}ms` }} />
          ))}
        </div>
        <div className="sc-quote">
          &ldquo;{t('29k? Payday is still 5 days away…', '29 ribu? Gajian masih 5 hari lagi…')}&rdquo; <span>Rina, Surabaya</span>
        </div>
        <div className="sc-quote">
          &ldquo;{t('Photo is too dark, skipping.', 'Fotonya gelap, aku skip.')}&rdquo; <span>Dimas, Medan</span>
        </div>
      </>
    );
  if (i === 2)
    return (
      <>
        <div className="sc-label">{t('RESULTS', 'HASIL')}</div>
        <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: '-0.02em' }}>
          {t('2.1×', '2,1×')} <span style={{ fontSize: 18 }}>{t('more sales', 'lebih laku')}</span>
        </div>
        <Bar label={t('Buy B', 'Beli B')} w={87} c="#F59E0B" v={t('8.7%', '8,7%')} />
        <Bar label={t('Buy A', 'Beli A')} w={41} c="#93A5D9" v={t('4.1%', '4,1%')} />
        <Row k={t('Java', 'Jawa')} v={<span style={{ color: '#92400E', fontWeight: 700 }}>{t('B wins', 'B menang')}</span>} />
        <Row k="Sulawesi" v={<span style={{ color: '#1E3A8A', fontWeight: 700 }}>{t('A wins', 'A menang')}</span>} />
      </>
    );
  if (i === 3)
    return (
      <>
        <div className="sc-label">{t('CRITIC NOTES', 'CATATAN AGEN KRITIK')}</div>
        <ol className="sc-notes">
          <li>{t('Your photo is dark; 40% of Gen Z skip right away.', 'Fotomu gelap, 40% Gen Z langsung skip.')}</li>
          <li>{t('"A whole pot of rice, gone" is strong. Keep it.', '“Nasi sebakul habis” itu kuat, pertahankan.')}</li>
          <li>{t('Rp29k is too pricey outside Java. Try Rp27k.', 'Rp29 rb kemahalan buat luar Jawa, coba Rp27 rb.')}</li>
        </ol>
        <div className="sc-c">
          <strong>{t('Version C (new)', 'Versi C (baru)')}</strong>
          {t(
            '“3 spoons, a whole pot of rice gone. No preservatives, seriously spicy.” · Rp27,000 · bright close-up photo',
            '“3 sendok, nasi sebakul habis. Tanpa pengawet, pedasnya nampol.” · Rp27.000 · foto close-up terang'
          )}
        </div>
      </>
    );
  return (
    <>
      <div className="sc-label">{t('COMPARISON', 'PERBANDINGAN')}</div>
      <Bar label={t('Ver. A', 'Versi A')} w={41} c="#93A5D9" v={t('4.1%', '4,1%')} />
      <Bar label={t('Ver. B', 'Versi B')} w={62} c="#F59E0B" v={t('8.7%', '8,7%')} />
      <Bar label={t('Ver. C', 'Versi C')} w={100} c="#BE185D" v={t('13.9%', '13,9%')} />
      <span className="small">{t('Example numbers for the story.', 'Angka contoh untuk cerita.')}</span>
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
