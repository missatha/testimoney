'use client';

import Link from 'next/link';
import SiteFooter from './SiteFooter';
import SiteNav from './SiteNav';
import { useT } from '@/lib/i18n';

const DOES_EN = [
  { t: 'Reads every comment', d: 'Hundreds of comments and shopper thoughts are summarized into patterns: who skipped, why, and where.' },
  { t: 'Specific critique', d: 'Not "less appealing", but "the first 3 seconds of your video drag on; Gen Z already scrolled away".' },
  { t: 'Flags risky claims', d: 'Marks claims like "cures", "100% halal", or "BPOM" that need proof, before they become a problem.' },
  { t: 'Writes Version C', d: 'Combines the strengths of every version into a new caption, price, and visual direction. One click to retest.' },
];
const DOES_ID = [
  { t: 'Baca semua komentar', d: 'Ratusan komentar dan isi kepala warga dirangkum jadi pola: siapa yang skip, kenapa, dan di daerah mana.' },
  { t: 'Kritik yang spesifik', d: 'Bukan "kurang menarik", tapi "3 detik pertama videomu kelamaan, Gen Z udah scroll duluan".' },
  { t: 'Cek klaim berisiko', d: 'Menandai klaim seperti "menyembuhkan", "100% halal", atau "BPOM" yang perlu bukti, sebelum jadi masalah.' },
  { t: 'Racik Versi C', d: 'Gabungin kekuatan semua versi jadi caption, harga, dan arahan visual baru. Satu klik buat tes ulang.' },
];

export default function CriticView() {
  const { t, lang } = useT();
  const DOES = lang === 'id' ? DOES_ID : DOES_EN;
  return (
    <>
      <SiteNav active="critic" />
      <section className="lsec" style={{ paddingTop: 40 }}>
        <span className="eyebrow">{t('Critic Agent', 'Agen Kritik')}</span>
        <h1 className="lh2">{t('From feedback to a better version.', 'Nggak cuma nilai. Dia juga benerin.')}</h1>
        <p className="lsub">
          {t(
            'Most research tools stop at a report. The Critic goes one step further: it reads the results, gives honest critique, then writes a stronger version to retest.',
            'Kebanyakan alat riset berhenti di laporan. Agen Kritik lanjut satu langkah: baca hasil uji, kasih kritik jujur, terus nulis versi yang lebih kuat buat dites ulang.'
          )}
        </p>
        <div className="row" style={{ marginTop: 28, alignItems: 'flex-start' }}>
          <div className="grid2" style={{ flex: '999 1 520px' }}>
            {DOES.map((x, i) => (
              <div className="card" key={x.t}>
                <span className="step-num" style={{ fontSize: 30 }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h2 className="h2">{x.t}</h2>
                <p className="small" style={{ fontSize: 14, lineHeight: 1.5 }}>
                  {x.d}
                </p>
              </div>
            ))}
          </div>
          <aside className="side">
            <div className="critic" style={{ margin: 0 }}>
              <div className="sc-label">{t('SAMPLE CRITIC NOTES', 'CONTOH CATATAN AGEN KRITIK')}</div>
              <ol className="critic-notes">
                <li>{t('24% of shoppers scrolled right past. The first photo needs more punch.', '24% warga langsung scroll lewat. Foto pertama harus lebih nendang.')}</li>
                <li>{t('“A whole pot of rice, gone” is strong. Keep it.', '“Nasi sebakul habis” itu kuat, pertahankan.')}</li>
                <li>{t('Sulawesi is more price-sensitive. Try lowering it a bit.', 'Sulawesi lebih peka harga. Coba turunin sedikit.')}</li>
              </ol>
              <div className="versionc">
                <span className="vtag" style={{ color: '#9D174D' }}>
                  {t('VERSION C · BY CRITIC', 'VERSI C · RACIKAN AGEN KRITIK')}
                </span>
                <p style={{ fontWeight: 600, lineHeight: 1.45 }}>
                  &ldquo;{t('3 spoons, a whole pot of rice gone. No preservatives, seriously spicy.', '3 sendok, nasi sebakul habis. Tanpa pengawet, pedasnya nampol.')}&rdquo;
                </p>
                <span className="small">{t('Rp27,000 · close-up photo, side lighting', 'Rp27.000 · foto close-up, cahaya dari samping')}</span>
              </div>
            </div>
            <Link href="/uji" className="btn">
              {t('Try the Critic', 'Coba Agen Kritik')}
            </Link>
          </aside>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
