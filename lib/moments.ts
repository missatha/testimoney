/**
 * Momen nyata yang memengaruhi keputusan beli.
 * Dideteksi dari tanggal (kalender), lalu dikirim ke AI sebagai konteks dan dipakai mode offline.
 */
export interface Moment {
  id: string;
  label: string;
  desc: string;
  /** Dorongan untuk menunda beli / scroll lewat (0–1). */
  delay: number;
  /** Seberapa kuat kata promo/diskon menarik (0–1). */
  promoPull: number;
  /** Tambahan kepekaan harga (0–1). */
  priceSensitivity: number;
  /** Wilayah yang paling terdampak (kosong = semua). */
  regions: string[];
  /** Tambahan minat beli di wilayah terdampak (0–1). */
  regionalBoost: number;
}

export const MOMENTS: Moment[] = [
  {
    id: 'harbolnas',
    label: 'Menjelang 12.12',
    desc: 'Banyak yang menahan belanja sampai Harbolnas, dan lebih peka promo.',
    delay: 0.25,
    promoPull: 0.35,
    priceSensitivity: 0.1,
    regions: [],
    regionalBoost: 0,
  },
  {
    id: 'tanggal_tua',
    label: 'Tanggal tua',
    desc: 'Dompet menipis, orang lebih pelit dan banyak pikir.',
    delay: 0.15,
    promoPull: 0.2,
    priceSensitivity: 0.3,
    regions: [],
    regionalBoost: 0,
  },
  {
    id: 'gajian',
    label: 'Habis gajian',
    desc: 'Saldo baru masuk, orang lebih royal dan cepat checkout.',
    delay: -0.15,
    promoPull: 0,
    priceSensitivity: -0.15,
    regions: [],
    regionalBoost: 0,
  },
  {
    id: 'natal',
    label: 'Natal & tahun baru',
    desc: 'Belanja bahan masak dan hampers naik, terutama di Sulawesi Utara, NTT, Maluku, dan Papua.',
    delay: 0,
    promoPull: 0.1,
    priceSensitivity: -0.05,
    regions: ['sulawesi', 'bali_nt', 'maluku', 'papua'],
    regionalBoost: 0.2,
  },
  {
    id: 'musim_hujan',
    label: 'Musim hujan',
    desc: 'Pembeli di luar Jawa khawatir paket telat dan ongkir naik.',
    delay: 0.08,
    promoPull: 0.05,
    priceSensitivity: 0.05,
    regions: ['sumatra', 'kalimantan', 'sulawesi', 'bali_nt', 'maluku', 'papua'],
    regionalBoost: -0.08,
  },
];

export function momentById(id: string): Moment | undefined {
  return MOMENTS.find((m) => m.id === id);
}

/** Momen yang aktif pada tanggal tertentu (zona waktu lokal browser/server). */
export function detectMoments(date = new Date()): string[] {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const out: string[] = [];
  if ((m === 11 && d >= 25) || (m === 12 && d <= 12)) out.push('harbolnas');
  if (d >= 15 && d <= 24) out.push('tanggal_tua');
  if (d >= 25 || d <= 5) out.push('gajian');
  if (m === 12 && d >= 10) out.push('natal');
  if (m >= 11 || m <= 3) out.push('musim_hujan');
  return out;
}

export function momentContext(ids: string[]): string {
  const list = ids.map(momentById).filter((x): x is Moment => Boolean(x));
  if (!list.length) return 'Tidak ada momen khusus.';
  return list.map((x) => `- ${x.label}: ${x.desc}`).join('\n');
}
