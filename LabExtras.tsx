'use client';

/**
 * Strategy Lab additions:
 * - TrendSignals: classifies a search-interest series (e.g. Google Trends CSV) into steady growth, viral spike, decline, or stable.
 * - RegionalPreferences: per-region drivers measured from the simulation itself plus BPS/APJII indicators (no cultural assumptions).
 * - PackagingTab: label compliance checklist (BPOM label rules), thumbnail legibility preview, and panel results for packaging versions.
 */
import { useMemo, useState } from 'react';
import { META, REGIONS, formatRupiah } from '@/lib/data';
import { num, useT } from '@/lib/i18n';
import { regionName } from '@/lib/labels';
import type { ClusterResult, Cluster, ContentVersion, Stats, VersionId } from '@/lib/types';
import { VERSION_COLOR, VERSION_INK, pct } from '@/lib/ui';
import LineChart, { Legend } from './LineChart';

/* ---------------- Trend signals ---------------- */

const SAMPLE =
  '22, 24, 23, 25, 27, 26, 28, 30, 29, 31, 33, 32, 35, 36, 38, 37, 40, 42, 41, 44, 46, 45, 48, 50, 52, 51';

export function analyzeTrend(values: number[]) {
  const n = values.length;
  const recent = values.slice(-12);
  const m = recent.length;
  const mean = recent.reduce((a, b) => a + b, 0) / Math.max(1, m);
  // Least-squares slope over the last 12 points, as % of the mean per week.
  const xm = (m - 1) / 2;
  let sxy = 0;
  let sxx = 0;
  recent.forEach((y, i) => {
    sxy += (i - xm) * (y - mean);
    sxx += (i - xm) ** 2;
  });
  const slope = sxx ? sxy / sxx : 0;
  const slopePct = mean ? (slope / mean) * 100 : 0;
  const sorted = [...values].sort((a, b) => a - b);
  const median = sorted[Math.floor(n / 2)] || 1;
  const peak = Math.max(...values);
  const peakIdx = values.indexOf(peak);
  const spikiness = peak / Math.max(1e-9, median);
  const last4 = values.slice(-4).reduce((a, b) => a + b, 0) / Math.min(4, n);
  const prev8 = values.slice(-12, -4);
  const momentum = prev8.length ? last4 / (prev8.reduce((a, b) => a + b, 0) / prev8.length) : 1;

  let kind: 'spike' | 'growth' | 'decline' | 'stable';
  if (spikiness > 2.5 && last4 < 0.6 * peak && peakIdx < n - 2) kind = 'spike';
  else if (slopePct >= 1 && spikiness < 2.5) kind = 'growth';
  else if (slopePct <= -1) kind = 'decline';
  else kind = 'stable';
  return { slopePct, spikiness, momentum, kind };
}

export function TrendSignals() {
  const { t } = useT();
  const [keyword, setKeyword] = useState(t('shallot sambal', 'sambal bawang'));
  const [raw, setRaw] = useState(SAMPLE);
  const values = useMemo(
    () =>
      raw
        .split(/[\s,;]+/)
        .map((x) => Number(x.replace(/[^\d.]/g, '')))
        .filter((x) => Number.isFinite(x) && x >= 0),
    [raw],
  );
  const ok = values.length >= 8;
  const a = ok ? analyzeTrend(values) : null;
  const label = a
    ? {
        growth: t('Steady growth', 'Tumbuh konsisten'),
        spike: t('Viral spike (fading)', 'Lonjakan viral (mulai turun)'),
        decline: t('Declining', 'Menurun'),
        stable: t('Stable', 'Stabil'),
      }[a.kind]
    : '';
  const advice = a
    ? {
        growth: t(
          'Demand is building steadily. Good time to invest in content and stock.',
          'Permintaan naik terus. Waktu yang pas buat investasi konten dan stok.',
        ),
        spike: t(
          'Interest peaked and is fading. Avoid large stock; use short, cheap promos only.',
          'Minat sudah lewat puncak dan turun. Jangan stok besar; cukup promo singkat dan murah.',
        ),
        decline: t(
          'Interest is shrinking. Refresh the angle or bundle it with a growing product.',
          'Minat menyusut. Segarkan sudut jualan atau bundling dengan produk yang sedang naik.',
        ),
        stable: t('Evergreen demand. Compete on price, trust, and reviews.', 'Permintaan stabil. Bersaing di harga, kepercayaan, dan ulasan.'),
      }[a.kind]
    : '';
  const series = [{ name: keyword || t('Search interest', 'Minat pencarian'), color: '#B45309', values }];

  return (
    <section className="card">
      <h2 className="h2">{t('Trend signal: steady trend or passing spike?', 'Sinyal tren: tren beneran atau cuma viral sesaat?')}</h2>
      <p className="small" style={{ lineHeight: 1.5 }}>
        {t(
          'Paste weekly search-interest values for your keyword (Google Trends → Explore → download CSV, then copy the numbers). The sample is illustrative.',
          'Tempel angka minat pencarian mingguan untuk kata kuncimu (Google Trends → Explore → unduh CSV, lalu salin angkanya). Data contoh hanya ilustrasi.',
        )}
      </p>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <div className="stack" style={{ flex: '1 1 260px', gap: 8 }}>
          <label className="label" htmlFor="tkw">
            {t('Keyword', 'Kata kunci')}
          </label>
          <input id="tkw" className="field" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
          <label className="label" htmlFor="tvals">
            {t('Weekly values (min. 8)', 'Nilai mingguan (min. 8)')}
          </label>
          <textarea id="tvals" className="field" rows={4} value={raw} onChange={(e) => setRaw(e.target.value)} />
          {a && (
            <div className="kpis">
              <div className="kpi hi">
                <span>{t('Signal', 'Sinyal')}</span>
                <strong>{label}</strong>
              </div>
              <div className="kpi">
                <span>{t('Slope (12 wk)', 'Kemiringan (12 mgg)')}</span>
                <strong>
                  {a.slopePct >= 0 ? '+' : ''}
                  {num(a.slopePct, 1)}%/{t('wk', 'mgg')}
                </strong>
              </div>
              <div className="kpi">
                <span>{t('Peak / median', 'Puncak / median')}</span>
                <strong>{num(a.spikiness, 1)}×</strong>
              </div>
            </div>
          )}
        </div>
        <div className="stack" style={{ flex: '2 1 420px', gap: 8, minWidth: 0 }}>
          {ok ? (
            <>
              <LineChart
                ariaLabel={t('Weekly search interest', 'Minat pencarian mingguan')}
                xLabels={values.map((_, i) => `${t('W', 'M')}${i + 1}`)}
                series={series}
                formatLeft={(v) => v.toFixed(0)}
                height={200}
              />
              <Legend series={series} />
              <div className="tip">{advice}</div>
            </>
          ) : (
            <p className="small">{t('Enter at least 8 weekly values.', 'Masukkan minimal 8 nilai mingguan.')}</p>
          )}
        </div>
      </div>
      <p className="small">
        {t(
          'Method: least-squares slope over the last 12 weeks and peak-to-median ratio. A spike is a peak above 2.5× the median that has already fallen below 60% of its height.',
          'Metode: kemiringan kuadrat terkecil 12 minggu terakhir dan rasio puncak terhadap median. Lonjakan = puncak di atas 2,5× median yang sudah turun di bawah 60% tingginya.',
        )}
      </p>
    </section>
  );
}

/* ---------------- Regional preferences ---------------- */

export function RegionalPreferences({ stats, clusters, results, winner }: { stats: Stats; clusters: Cluster[]; results: ClusterResult[]; winner: ContentVersion }) {
  const { t } = useT();
  const rows = useMemo(() => {
    const byCluster = new Map(results.map((r) => [r.clusterId, r]));
    return stats.regions
      .map((rs) => {
        const r = REGIONS.find((x) => x.id === rs.regionId)!;
        const cl = clusters.filter((c) => c.regionId === rs.regionId).sort((a, b) => b.count - a.count);
        // Most common reason for the regional winner, taken from the cluster results (weighted by cluster size).
        const tally: Record<string, number> = {};
        const win = rs.winner === 'seri' ? stats.winner : rs.winner;
        cl.forEach((c) => {
          const res = byCluster.get(c.id);
          if (!res) return;
          // Only count clusters where the regional winner was also the cluster's top pick, so the reason explains a win.
          const top = (Object.entries(res.choice) as [string, number][]).filter(([k]) => k !== 'skip').sort((x, y) => y[1] - x[1])[0]?.[0];
          const why = top === win ? res.reasons[win as VersionId] : undefined;
          if (why) tally[why] = (tally[why] ?? 0) + c.count;
        });
        const topReason = Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '–';
        const skip = cl.reduce((a, c) => a + (byCluster.get(c.id)?.choice.skip ?? 0) * c.count, 0) / Math.max(1, cl.reduce((a, c) => a + c.count, 0));
        const burden = winner.price / (r.spendingPerCapita / 30);
        return {
          id: rs.regionId,
          name: regionName(r),
          total: rs.total,
          winner: rs.winner,
          spendIdx: r.spendingPerCapita / META.nationalSpendingPerCapita,
          internet: r.internetRate,
          burden,
          skip,
          topReason,
        };
      })
      .sort((a, b) => b.total - a.total);
  }, [stats, clusters, results, winner]);

  return (
    <section className="card">
      <h2 className="h2">{t('What drives each region (measured, not assumed)', 'Apa yang menggerakkan tiap wilayah (diukur, bukan dianggap)')}</h2>
      <div style={{ overflowX: 'auto' }}>
        <table className="tbl">
          <thead>
            <tr>
              <th>{t('Region', 'Wilayah')}</th>
              <th>{t('Spending index', 'Indeks belanja')}</th>
              <th>{t('Internet', 'Internet')}</th>
              <th>{t('Price burden', 'Beban harga')}</th>
              <th>{t('Skip rate', 'Tingkat skip')}</th>
              <th>{t('Winner', 'Pemenang')}</th>
              <th>{t('Main reason (from simulation)', 'Alasan utama (dari simulasi)')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <strong>{r.name}</strong>
                </td>
                <td>{num(r.spendIdx, 2)}</td>
                <td>{pct(r.internet, 0)}</td>
                <td title={t('Price as a share of daily per-capita spending', 'Harga dibanding pengeluaran per kapita harian')}>{pct(r.burden, 0)}</td>
                <td>{pct(r.skip, 0)}</td>
                <td style={{ fontWeight: 800, color: r.winner === 'seri' ? '#57534E' : VERSION_INK[r.winner] }}>{r.winner === 'seri' ? t('Tie', 'Seri') : r.winner}</td>
                <td className="small" style={{ fontSize: 13 }}>
                  {r.topReason}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="small" style={{ lineHeight: 1.5 }}>
        {t(
          `Spending index = regional per-capita spending ÷ national average (BPS Susenas). Internet = penetration (APJII 2025; some regions estimated). Price burden = ${formatRupiah(winner.price)} ÷ daily per-capita spending. Reasons come from the simulated shoppers, not from assumptions about ethnicity or culture.`,
          `Indeks belanja = pengeluaran per kapita wilayah ÷ rata-rata nasional (BPS Susenas). Internet = penetrasi (APJII 2025; sebagian wilayah masih estimasi). Beban harga = ${formatRupiah(winner.price)} ÷ pengeluaran per kapita harian. Alasan berasal dari warga simulasi, bukan anggapan soal suku atau budaya.`,
        )}
      </p>
    </section>
  );
}

/* ---------------- Packaging Intelligence ---------------- */

/** Mandatory label items for processed food (Peraturan BPOM No. 31 Tahun 2018 tentang Label Pangan Olahan), plus halal labeling. */
const LABEL_ITEMS: { id: string; en: string; idn: string; required: boolean }[] = [
  { id: 'name', en: 'Product name', idn: 'Nama produk', required: true },
  { id: 'ingredients', en: 'Ingredient list', idn: 'Daftar bahan yang digunakan', required: true },
  { id: 'netto', en: 'Net weight / net content', idn: 'Berat bersih atau isi bersih', required: true },
  { id: 'producer', en: 'Producer / importer name and address', idn: 'Nama dan alamat produsen/importir', required: true },
  { id: 'permit', en: 'Distribution permit (BPOM MD/ML or P-IRT)', idn: 'Nomor izin edar (BPOM MD/ML atau P-IRT)', required: true },
  { id: 'code', en: 'Production code', idn: 'Kode produksi', required: true },
  { id: 'expiry', en: 'Best before / expiry date', idn: 'Keterangan kedaluwarsa', required: true },
  { id: 'halal', en: 'Halal logo (only with a valid certificate)', idn: 'Logo halal (hanya jika bersertifikat)', required: false },
  { id: 'nutrition', en: 'Nutrition facts', idn: 'Informasi nilai gizi', required: false },
];

const DESIGN_ITEMS: { id: string; en: string; idn: string }[] = [
  { id: 'brand', en: 'Brand name readable at thumbnail size', idn: 'Nama merek terbaca di ukuran thumbnail' },
  { id: 'what', en: 'Clear what the product is within 1 second', idn: 'Jelas produknya apa dalam 1 detik' },
  { id: 'contrast', en: 'Strong contrast against a white marketplace background', idn: 'Kontras kuat di latar putih marketplace' },
  { id: 'hero', en: 'One main claim, not a wall of text', idn: 'Satu klaim utama, bukan tumpukan tulisan' },
];

export function PackagingTab({ stats, versions }: { stats: Stats; versions: ContentVersion[] }) {
  const { t } = useT();
  const [label, setLabel] = useState<Record<string, boolean>>({ name: true, netto: true });
  const [design, setDesign] = useState<Record<string, boolean>>({});
  const pack = versions.filter((v) => v.kind === 'packaging');
  const shown = pack.length ? pack : versions.filter((v) => v.image);
  const required = LABEL_ITEMS.filter((x) => x.required);
  const reqDone = required.filter((x) => label[x.id]).length;
  const designDone = DESIGN_ITEMS.filter((x) => design[x.id]).length;
  const missing = required.filter((x) => !label[x.id]);

  return (
    <div className="stack" style={{ gap: 16 }}>
      <section className="card">
        <h2 className="h2">{t('Packaging shelf test', 'Uji kemasan di etalase')}</h2>
        {pack.length ? (
          <div className="grid3" style={{ gridTemplateColumns: `repeat(${pack.length}, minmax(0, 1fr))` }}>
            {pack.map((v) => {
              const s = stats.versions.find((x) => x.id === v.id);
              return (
                <div key={v.id} className="score" style={{ borderColor: VERSION_COLOR[v.id] }}>
                  <span className="vtag" style={{ color: VERSION_INK[v.id] }}>
                    {t('VERSION', 'VERSI')} {v.id}
                  </span>
                  <span className="n">{s ? pct(s.chooseRate, 0) : '–'}</span>
                  <span className="small">
                    {t('picked', 'dipilih')} · {s ? pct(s.buyRate) : '–'} {t('bought', 'membeli')}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="small" style={{ lineHeight: 1.5 }}>
            {t(
              'No version is marked as packaging yet. In the Upload step, upload your packaging designs and set the type to "Packaging" to compare them on the panel.',
              'Belum ada versi bertipe kemasan. Di langkah Unggah, unggah desain kemasan lalu pilih jenis "Kemasan" untuk membandingkannya di panel.',
            )}
          </p>
        )}
        {shown.length > 0 && (
          <>
            <h3 className="h2" style={{ fontSize: 15 }}>
              {t('Thumbnail preview: how it looks in a marketplace grid', 'Pratinjau thumbnail: tampilan di grid marketplace')}
            </h3>
            <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-end' }}>
              {shown.map((v) => (
                <div key={v.id} className="stack" style={{ gap: 6, width: 'auto' }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', background: '#fff', padding: 10, borderRadius: 12, border: '1px solid #E7E0D6' }}>
                    {[160, 96, 56].map((sz) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={sz} src={v.image} alt={t(`Version ${v.id} at ${sz}px`, `Versi ${v.id} ukuran ${sz}px`)} width={sz} height={sz} style={{ objectFit: 'cover', borderRadius: 6 }} />
                    ))}
                  </div>
                  <span className="small">
                    {t('Version', 'Versi')} {v.id} · 160 / 96 / 56 px
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <div className="row" style={{ alignItems: 'flex-start' }}>
        <section className="card" style={{ flex: '1 1 380px', minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
            <h2 className="h2">{t('Label compliance check', 'Cek kelengkapan label')}</h2>
            <strong style={{ color: reqDone === required.length ? '#15803D' : '#B45309' }}>
              {reqDone}/{required.length}
            </strong>
          </div>
          {LABEL_ITEMS.map((x) => (
            <label key={x.id} style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14 }}>
              <input type="checkbox" checked={Boolean(label[x.id])} onChange={(e) => setLabel({ ...label, [x.id]: e.target.checked })} />
              <span>
                {t(x.en, x.idn)}
                {!x.required && <em className="small"> · {t('if applicable', 'jika berlaku')}</em>}
              </span>
            </label>
          ))}
          {missing.length > 0 ? (
            <div className="risk">
              <strong>{t('Still missing', 'Masih kurang')}</strong>
              <p>{missing.map((x) => t(x.en, x.idn)).join(', ')}.</p>
            </div>
          ) : (
            <p className="small">{t('All mandatory label items are present.', 'Semua keterangan wajib sudah ada.')}</p>
          )}
          <p className="small" style={{ lineHeight: 1.45 }}>
            {t(
              'Reference: BPOM Regulation No. 31 of 2018 on Processed Food Labels; halal labeling follows Law No. 33 of 2014. A checklist, not legal advice.',
              'Acuan: Peraturan BPOM No. 31 Tahun 2018 tentang Label Pangan Olahan; label halal mengikuti UU No. 33 Tahun 2014. Ini daftar periksa, bukan nasihat hukum.',
            )}
          </p>
        </section>
        <section className="card" style={{ flex: '1 1 320px', minWidth: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
            <h2 className="h2">{t('Online shelf readiness', 'Kesiapan di etalase online')}</h2>
            <strong>
              {designDone}/{DESIGN_ITEMS.length}
            </strong>
          </div>
          {DESIGN_ITEMS.map((x) => (
            <label key={x.id} style={{ display: 'flex', gap: 10, alignItems: 'center', fontSize: 14 }}>
              <input type="checkbox" checked={Boolean(design[x.id])} onChange={(e) => setDesign({ ...design, [x.id]: e.target.checked })} />
              <span>{t(x.en, x.idn)}</span>
            </label>
          ))}
          <p className="small" style={{ lineHeight: 1.45 }}>
            {t(
              'Use the thumbnail preview above to judge each point. Shoppers decide from small images in search results, so legibility at 56–96 px matters.',
              'Pakai pratinjau thumbnail di atas untuk menilai tiap poin. Pembeli memutuskan dari gambar kecil di hasil pencarian, jadi keterbacaan di 56–96 px penting.',
            )}
          </p>
        </section>
      </div>
    </div>
  );
}
