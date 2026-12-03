import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';
import SiteNav from '@/components/SiteNav';

export const metadata = { title: 'Critic · Testimoney' };

const DOES = [
  { t: 'Baca semua komentar', d: 'Ratusan komentar dan isi kepala warga dirangkum jadi pola: siapa yang skip, kenapa, dan di daerah mana.' },
  { t: 'Kritik yang spesifik', d: 'Bukan "kurang menarik", tapi "3 detik pertama videomu kelamaan, Gen Z udah scroll duluan".' },
  { t: 'Cek klaim berisiko', d: 'Menandai klaim seperti "menyembuhkan", "100% halal", atau "BPOM" yang perlu bukti, sebelum jadi masalah.' },
  { t: 'Racik Versi C', d: 'Gabungin kekuatan semua versi jadi caption, harga, dan arahan visual baru. Satu klik buat tes ulang.' },
];

export default function CriticPage() {
  return (
    <>
      <SiteNav active="critic" />
      <section className="lsec" style={{ paddingTop: 40 }}>
        <span className="eyebrow">Critic Agent</span>
        <h1 className="lh2">Nggak cuma nilai. Dia juga benerin.</h1>
        <p className="lsub">
          Kebanyakan alat riset berhenti di laporan. Critic lanjut satu langkah: baca hasil uji, kasih kritik jujur, terus nulis versi
          yang lebih kuat buat dites ulang.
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
              <div className="sc-label">CONTOH CATATAN CRITIC</div>
              <ol className="critic-notes">
                <li>24% warga langsung scroll lewat. Foto pertama harus lebih nendang.</li>
                <li>&ldquo;Nasi sebakul habis&rdquo; itu kuat, pertahankan.</li>
                <li>Sulawesi lebih peka harga. Coba turunin sedikit.</li>
              </ol>
              <div className="versionc">
                <span className="vtag" style={{ color: '#9D174D' }}>
                  VERSI C · RACIKAN CRITIC
                </span>
                <p style={{ fontWeight: 600, lineHeight: 1.45 }}>&ldquo;3 sendok, nasi sebakul habis. Tanpa pengawet, pedasnya nampol.&rdquo;</p>
                <span className="small">Rp27.000 · foto close-up, cahaya dari samping</span>
              </div>
            </div>
            <Link href="/uji" className="btn">
              Try the Critic
            </Link>
          </aside>
        </div>
      </section>
      <SiteFooter />
    </>
  );
}
