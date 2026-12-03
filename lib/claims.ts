/**
 * Cek klaim berisiko di caption.
 * Aturan sederhana berbasis kata kunci, untuk mengingatkan seller (bukan nasihat hukum).
 */
import type { ClaimFlag, ContentVersion } from './types';
import { tr } from './lang';

const RULES: { re: RegExp; note: string; en: string }[] = [
  { re: /\b(menyembuhkan|sembuh total|obat (segala|semua)|mengobati)\b/i, note: 'Klaim menyembuhkan hanya boleh untuk produk yang terdaftar sebagai obat.', en: 'Cure claims are only allowed for products registered as medicine.' },
  { re: /\b(100% ?halal|dijamin halal|pasti halal)\b/i, note: 'Klaim halal sebaiknya disertai sertifikat halal yang sah.', en: 'Halal claims should come with a valid halal certificate.' },
  { re: /\b(bpom|izin bpom|terdaftar bpom)\b/i, note: 'Pastikan nomor izin BPOM-nya ada dan bisa dicek.', en: 'Make sure the BPOM permit number exists and can be verified.' },
  { re: /\b(tanpa efek samping|aman 100%|100% aman)\b/i, note: 'Klaim mutlak soal keamanan sulit dibuktikan dan bisa dianggap menyesatkan.', en: 'Absolute safety claims are hard to prove and may be seen as misleading.' },
  { re: /\b(terbaik se-?indonesia|nomor ?1 di indonesia|paling laris se-?indonesia)\b/i, note: 'Klaim "terbaik/nomor 1" perlu data pendukung.', en: '"Best/number 1" claims need supporting data.' },
  { re: /\b(pasti untung|dijamin untung|garansi untung)\b/i, note: 'Janji keuntungan pasti berisiko dianggap menyesatkan.', en: 'Promises of guaranteed profit risk being seen as misleading.' },
  { re: /\b(turun \d+ ?kg|kurus dalam \d+ hari|pelangsing instan)\b/i, note: 'Klaim hasil instan untuk berat badan perlu bukti dan sering dipermasalahkan.', en: 'Instant weight-loss claims need proof and are often disputed.' },
];

export function checkClaims(versions: ContentVersion[]): ClaimFlag[] {
  const flags: ClaimFlag[] = [];
  versions.forEach((v) => {
    RULES.forEach((r) => {
      const m = v.caption.match(r.re);
      if (m) flags.push({ versionId: v.id, phrase: m[0], note: tr(r.en, r.note) });
    });
  });
  return flags;
}
