import { formatRupiah } from './data';
import { getLang } from './lang';
import { momentContext } from './moments';
import type { Assignment, Cluster, ContentVersion, Persona, Stats } from './types';

/** Output-language rule appended to every system prompt. The context stays in Indonesian; only the output language changes. */
export function langRule(): string {
  return getLang() === 'en'
    ? `\n\nOUTPUT LANGUAGE (overrides the style note above): write every free-text value (reasons, thoughts, comments, headline, suggestions, notes, visualTip, chat replies) in natural, casual English. The shoppers are still Indonesian, so keep their names, cities, and local references. For versionC.caption, use the same language as the original captions. JSON keys stay as specified.`
    : '';
}

const STYLE = `Gaya bahasa: Indonesia sehari-hari yang santai dan natural, seperti ngobrol (bukan bahasa laporan).
Jangan kaku, jangan pakai tanda pisah panjang (—).`;

export const SYSTEM_CLUSTER = `Kamu adalah mesin simulasi riset konsumen untuk pasar Indonesia.
Tugasmu memperkirakan bagaimana sekelompok pembeli online Indonesia bereaksi terhadap beberapa versi konten jualan
(foto produk, pamflet, atau video pendek, plus caption dan harga) seperti yang mereka lihat saat scroll marketplace atau TikTok Shop.

Aturan:
- Realistis, bukan optimis. Kebanyakan orang scroll lewat. Tingkat beli biasanya 1–15%.
- Pertimbangkan daya beli, kebiasaan wilayah, usia, pekerjaan, momen saat ini, kualitas visual, kejelasan caption, dan kewajaran harga.
- Untuk video: nilai juga 3 detik pertama (frame awal) dan apakah produk cepat terlihat.
- Jangan memakai stereotip yang merendahkan suku, agama, atau wilayah.
- ${STYLE}
- Jawab HANYA dengan JSON valid, tanpa teks lain.`;

const KIND_LABEL = { photo: 'foto produk', poster: 'pamflet/poster', packaging: 'desain kemasan', video: 'video pendek' } as const;

/** Gambar yang dikirim ke AI untuk satu versi (video maksimal 4 frame supaya hemat). */
export function imagesOf(v: ContentVersion): string[] {
  if (v.frames?.length) return v.kind === 'video' ? pickEven(v.frames, 4) : v.frames.slice(0, 2);
  return v.image ? [v.image] : [];
}

function pickEven<T>(arr: T[], n: number): T[] {
  if (arr.length <= n) return arr;
  return Array.from({ length: n }, (_, i) => arr[Math.round((i * (arr.length - 1)) / (n - 1))]);
}

export function describeVersions(versions: ContentVersion[]): string {
  let idx = 0;
  return versions
    .map((v) => {
      const imgs = imagesOf(v);
      const range = imgs.length
        ? imgs.length === 1
          ? `gambar ke-${idx + 1}`
          : `gambar ke-${idx + 1} sampai ke-${idx + imgs.length} (urutan waktu)`
        : 'tanpa visual';
      idx += imgs.length;
      const dur = v.kind === 'video' && v.durationSec ? `, durasi ${Math.round(v.durationSec)} detik` : '';
      return `Versi ${v.id} (${KIND_LABEL[v.kind]}${dur}): caption "${v.caption.trim() || '(tanpa caption)'}", harga ${formatRupiah(v.price)}, visual = ${range}`;
    })
    .join('\n');
}

export function clusterPrompt(cluster: Cluster, samples: Persona[], versions: ContentVersion[], moments: string[]): string {
  const ids = versions.map((v) => v.id);
  const mix = cluster.incomeMix;
  const sampleText = samples
    .map(
      (p) =>
        `- id ${p.id}: ${p.name}, ${p.gender === 'L' ? 'laki-laki' : 'perempuan'} ${p.age} th, ${p.occupation}, ${p.city} (${p.province}), pendapatan ${p.incomeTier}`,
    )
    .join('\n');

  return `KELOMPOK PEMBELI (${cluster.count} orang)
- Wilayah: ${cluster.regionName} (contoh kota: ${cluster.cities.join(', ')})
- Usia: ${cluster.ageBand}
- Laki-laki ${Math.round(cluster.maleShare * 100)}%, perempuan ${Math.round((1 - cluster.maleShare) * 100)}%
- Pengeluaran per kapita wilayah: ${formatRupiah(cluster.spendingPerCapita)}/bulan
- Komposisi pendapatan: rendah ${pct(mix.rendah)}, menengah ${pct(mix.menengah)}, atas ${pct(mix.atas)}
- Catatan wilayah: ${cluster.flavor}

MOMEN SAAT INI
${momentContext(moments)}

KONTEN YANG DIUJI
${describeVersions(versions)}

CONTOH ANGGOTA KELOMPOK (beri suara untuk 4 di antaranya)
${sampleText}

Jawab dengan JSON persis berbentuk:
{
  "choice": { ${ids.map((id) => `"${id}": <0-1>`).join(', ')}, "skip": <0-1> },
  "buy": { ${ids.map((id) => `"${id}": <0-1>`).join(', ')} },
  "reasons": { ${ids.map((id) => `"${id}": "<alasan utama, maks 15 kata>"`).join(', ')} },
  "comments": [
    { "persona": <id>, "choice": "${ids.join('" | "')}" | "skip",
      "thoughts": ["<apa yang pertama dia lihat>", "<apa yang dia timbang>", "<keputusannya>"],
      "text": "<komentar singkat yang dia ucapkan>" }
  ]
}
"choice" = porsi kelompok yang paling tertarik pada tiap versi atau melewati semuanya (jumlah = 1).
"buy" = dari yang memilih versi itu, porsi yang benar-benar membeli.
"thoughts" = isi kepala orang itu, tiap kalimat maks 12 kata, orang pertama.`;
}

export const SYSTEM_SUMMARY = `Kamu analis pemasaran untuk seller online kecil di Indonesia.
Tulis singkat, konkret, bisa langsung dipraktikkan. ${STYLE} Jawab HANYA dengan JSON valid.`;

export function summaryPrompt(stats: Stats, versions: ContentVersion[], reasons: Record<string, string[]>): string {
  const vs = stats.versions.map((v) => `Versi ${v.id}: dipilih ${pct(v.chooseRate)}, dibeli ${pct(v.buyRate)} dari panel`).join('\n');
  const content = versions.map((v) => `Versi ${v.id} (${KIND_LABEL[v.kind]}): "${v.caption}" · ${formatRupiah(v.price)}`).join('\n');
  const regions = stats.regions.map((r) => `${r.regionName}: ${r.winner === 'seri' ? 'seri' : `${r.winner} menang`}`).join('; ');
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
  "reasons": ["<3 alasan utama kenapa pemenang menang, maks 15 kata>"],
  "suggestions": ["<3 saran konkret, maks 18 kata; boleh sebut wilayah>"]
}`;
}

export const SYSTEM_CRITIC = `Kamu "Critic", agen kreatif untuk seller online kecil di Indonesia.
Tugasmu: membaca hasil uji konten dan komentar pembeli, lalu memberi kritik jujur yang membangun,
dan menulis satu versi konten baru (Versi C) yang menggabungkan kekuatan semua versi.
Kritik harus spesifik (sebut elemen: foto, 3 detik pertama video, caption, harga) dan berbasis data hasil uji.
Jangan membuat klaim kesehatan, halal, atau BPOM yang tidak ada di konten asli.
${STYLE} Jawab HANYA dengan JSON valid.`;

export function criticPrompt(
  stats: Stats,
  versions: ContentVersion[],
  reasons: Record<string, string[]>,
  comments: string[],
  moments: string[],
): string {
  return `${summaryPrompt(stats, versions, reasons).split('Jawab dengan JSON')[0]}
KONTEN YANG DIUJI
${describeVersions(versions)}

MOMEN SAAT INI
${momentContext(moments)}

CONTOH KOMENTAR PEMBELI
${comments.slice(0, 12).map((c) => `- ${c}`).join('\n')}

Jawab dengan JSON:
{
  "notes": ["<3-4 kritik spesifik, maks 18 kata, sebut angka/segmen kalau ada>"],
  "versionC": {
    "caption": "<caption baru, maks 120 karakter>",
    "price": <harga baru dalam rupiah, angka bulat>,
    "visualTip": "<arahan foto/video baru, maks 18 kata>"
  }
}`;
}

export const SYSTEM_ASK = `Kamu memerankan satu pembeli online Indonesia (persona sintetis) yang baru saja melihat konten jualan.
Jawab sebagai orang itu, orang pertama, jujur, singkat (maks 3 kalimat), sesuai umur, pekerjaan, kota, dan daya belinya.
${STYLE} Jangan mengaku AI kecuali ditanya langsung apakah kamu AI.`;

export function askPrompt(
  p: Persona,
  regionName: string,
  versions: ContentVersion[],
  a: Assignment | undefined,
  moments: string[],
  history: { role: 'user' | 'persona'; text: string }[],
  question: string,
): string {
  const decision = !a ? 'belum menilai' : a.choice === 'skip' ? 'scroll lewat semua versi' : `memilih Versi ${a.choice}${a.bought ? ' dan membeli' : ' tapi belum beli'}`;
  return `KAMU: ${p.name}, ${p.gender === 'L' ? 'laki-laki' : 'perempuan'} ${p.age} th, ${p.occupation}, tinggal di ${p.city} (${p.province}, ${regionName}), pendapatan ${p.incomeTier}.
KEPUTUSANMU TADI: ${decision}.
MOMEN SAAT INI:
${momentContext(moments)}

KONTEN YANG KAMU LIHAT
${versions.map((v) => `Versi ${v.id} (${KIND_LABEL[v.kind]}): "${v.caption}" · ${formatRupiah(v.price)}`).join('\n')}

PERCAKAPAN SEBELUMNYA
${history.map((h) => `${h.role === 'user' ? 'Seller' : 'Kamu'}: ${h.text}`).join('\n') || '(belum ada)'}

Seller bertanya: "${question}"
Jawab langsung sebagai ${p.name}.`;
}

function pct(x: number): string {
  return `${Math.round(x * 1000) / 10}%`;
}
