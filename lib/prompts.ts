import { formatRupiah } from './data';
import type { Cluster, ContentVersion, Persona, Stats } from './types';

export const SYSTEM_CLUSTER = `Kamu adalah mesin simulasi riset konsumen untuk pasar Indonesia.
Tugasmu memperkirakan bagaimana sekelompok pembeli online Indonesia bereaksi terhadap beberapa versi konten jualan
(foto produk, caption, harga) seperti yang mereka lihat saat scroll marketplace atau TikTok Shop.

Aturan:
- Bersikap realistis, bukan optimis. Kebanyakan orang scroll lewat. Tingkat beli biasanya 1–15%.
- Pertimbangkan daya beli kelompok, kebiasaan wilayah, usia, kualitas foto, kejelasan caption, dan kewajaran harga.
- Jangan memakai stereotip yang merendahkan suku, agama, atau wilayah.
- Komentar ditulis dalam bahasa Indonesia sehari-hari yang natural, maksimal 20 kata, boleh sedikit logat daerah.
- Jawab HANYA dengan JSON valid, tanpa teks lain.`;

export function clusterPrompt(cluster: Cluster, samples: Persona[], versions: ContentVersion[]): string {
  const ids = versions.map((v) => v.id);
  const verText = versions
    .map(
      (v, i) =>
        `Versi ${v.id}: caption "${v.caption.trim() || '(tanpa caption)'}", harga ${formatRupiah(v.price)}${
          v.image ? `, foto = gambar ke-${versions.slice(0, i + 1).filter((x) => x.image).length}` : ', tanpa foto'
        }`,
    )
    .join('\n');
  const mix = cluster.incomeMix;
  const sampleText = samples
    .map((p) => `- id ${p.id}: ${p.name}, ${p.gender === 'L' ? 'laki-laki' : 'perempuan'} ${p.age} th, ${p.city} (${p.province}), pendapatan ${p.incomeTier}`)
    .join('\n');

  return `KELOMPOK PEMBELI (${cluster.count} orang)
- Wilayah: ${cluster.regionName} (contoh kota: ${cluster.cities.join(', ')})
- Usia: ${cluster.ageBand}
- Laki-laki ${Math.round(cluster.maleShare * 100)}%, perempuan ${Math.round((1 - cluster.maleShare) * 100)}%
- Pengeluaran per kapita wilayah: ${formatRupiah(cluster.spendingPerCapita)}/bulan
- Komposisi pendapatan: rendah ${pct(mix.rendah)}, menengah ${pct(mix.menengah)}, atas ${pct(mix.atas)}
- Catatan wilayah: ${cluster.flavor}

KONTEN YANG DIUJI
${verText}

CONTOH ANGGOTA KELOMPOK (beri suara untuk 4 di antaranya)
${sampleText}

Jawab dengan JSON persis berbentuk:
{
  "choice": { ${ids.map((id) => `"${id}": <0-1>`).join(', ')}, "skip": <0-1> },
  "buy": { ${ids.map((id) => `"${id}": <0-1>`).join(', ')} },
  "reasons": { ${ids.map((id) => `"${id}": "<alasan utama orang memilih/menolak versi ${id}, maks 15 kata>"`).join(', ')} },
  "comments": [ { "persona": <id dari daftar contoh>, "choice": "${ids.join('" | "')}" | "skip", "text": "<komentar>" } ]
}
"choice" = porsi kelompok yang paling tertarik pada tiap versi atau melewati semuanya (jumlah = 1).
"buy" = dari yang memilih versi itu, porsi yang benar-benar membeli.`;
}

export const SYSTEM_SUMMARY = `Kamu analis pemasaran untuk seller online kecil di Indonesia.
Tulis singkat, konkret, dan bisa langsung dipraktikkan. Jawab HANYA dengan JSON valid.`;

export function summaryPrompt(stats: Stats, versions: ContentVersion[], reasons: Record<string, string[]>): string {
  const vs = stats.versions
    .map((v) => `Versi ${v.id}: dipilih ${pct(v.chooseRate)}, dibeli ${pct(v.buyRate)} dari panel`)
    .join('\n');
  const content = versions.map((v) => `Versi ${v.id}: "${v.caption}" — ${formatRupiah(v.price)}`).join('\n');
  const regions = stats.regions
    .map((r) => `${r.regionName}: ${r.winner === 'seri' ? 'seri' : `${r.winner} menang`}`)
    .join('; ');
  const rs = Object.entries(reasons)
    .map(([id, list]) => `Versi ${id}: ${list.slice(0, 5).join(' | ')}`)
    .join('\n');

  return `HASIL SIMULASI (${stats.total} pembeli sintetis)
${vs}
Pemenang: Versi ${stats.winner} (${stats.multiplier.toFixed(1)}× dibanding runner-up)
Per wilayah: ${regions}

KONTEN
${content}

ALASAN DARI KELOMPOK PEMBELI
${rs}

Jawab dengan JSON:
{
  "headline": "<satu kalimat kesimpulan, maks 15 kata>",
  "reasons": ["<3 alasan utama kenapa pemenang menang, masing-masing maks 15 kata>"],
  "suggestions": ["<3 saran revisi konkret, masing-masing maks 18 kata; boleh sebut wilayah tertentu>"]
}`;
}

function pct(x: number): string {
  return `${Math.round(x * 1000) / 10}%`;
}
