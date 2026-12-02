# Testimoney

> testimoni dulu, cuan kemudian

Uji konten jualan (foto, caption, harga) ke ribuan **pembeli sintetis Indonesia** sebelum posting.
Prototipe untuk *Innovation in AIction: AI Talkshow & Curated Demo Day* (8 Desember 2026).

## Alur

1. **Unggah**: 2–3 versi konten, pilih wilayah dan usia target.
2. **Arena**: panel pembeli sintetis menilai secara langsung; klik ikon untuk melihat profil.
3. **Hasil**: pemenang, alasan, saran revisi, tingkat keyakinan.
4. **Peta**: pemenang per wilayah Indonesia.

## Cara kerja

```
data/regions.json  ──►  lib/personas.ts  ──►  kluster (wilayah × usia)  ──►  /api/simulate (1 panggilan AI per kluster)
 (BPS: penduduk,         panel N persona                                        │
  pengeluaran,           berbobot                                               ▼
  internet)                                         lib/aggregate.ts: bagi pilihan ke tiap persona → statistik
                                                                                │
                                                                                ▼
                                                                    /api/summary: alasan + saran revisi
```

- **Panel berbobot**: bobot tiap sel = penduduk × porsi usia × tingkat internet × faktor belanja online usia.
  Jadi panel mewakili orang yang realistis belanja online, bukan seluruh penduduk.
- **Hemat biaya**: AI dipanggil per kluster (maks 28), bukan per orang. Hasilnya dibagikan ke anggota kluster.
- **Multimodal**: foto produk dikirim ke model (diperkecil ke 640 px di browser).
- **Tidak pernah macet**: jika API key kosong atau AI gagal, otomatis memakai mode offline (`lib/mock.ts`).

## Menjalankan

```bash
npm install
cp .env.example .env.local   # isi LLM_PROVIDER dan API key
npm run dev                  # buka http://localhost:3000
```

| `LLM_PROVIDER` | Butuh | Model default |
|---|---|---|
| `mock` | tidak ada | aturan sederhana (offline) |
| `anthropic` | `ANTHROPIC_API_KEY` | `claude-haiku-5-5` |
| `openai` | `OPENAI_API_KEY` | `gpt-4o-mini` |
| `gemini` | `GEMINI_API_KEY` | `gemini-2.5-flash` |

Ganti model lewat `LLM_MODEL` jika nama model berubah.

## Data

`data/regions.json` saat ini berisi **angka perkiraan sementara**. Ganti dengan tabel BPS:

1. Unduh dari bps.go.id sebagai CSV, simpan di `data/bps/`:
   - Jumlah Penduduk Menurut Provinsi, 2026
   - Rata-rata Pengeluaran per Kapita Sebulan Menurut Provinsi, 2025 (Susenas)
2. Jalankan:
   ```bash
   npm run import:bps -- --penduduk data/bps/penduduk.csv --pengeluaran data/bps/pengeluaran.csv
   ```
3. Komposisi usia (`ageBands[].share`) diisi manual dari tabel *Jumlah Penduduk Menurut Kelompok Umur dan Jenis Kelamin, 2026*.
4. Tingkat internet (`internetRate`) diisi dari data BPS/APJII per provinsi.

## Deploy

### GitHub Pages (mode offline, gratis)

1. Push repo ke GitHub (repo harus **public** untuk akun gratis).
2. Buka **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Setiap push ke `main`, workflow `.github/workflows/pages.yml` membangun situs statis.
4. Link: `https://<username>.github.io/testimoney/`

Di GitHub Pages tidak ada server, jadi simulasi berjalan di browser memakai mode offline (`lib/mock.ts`).
Coba lokal: `NEXT_PUBLIC_BASE_PATH=/testimoney npm run build:pages` → hasil di folder `out/`.

### Vercel / server (mode AI)

Import repo di [vercel.com](https://vercel.com), isi environment variables yang sama dengan `.env.local`.

## Batasan (jujur)

- Simulasi membantu keputusan, **bukan ramalan pasti**. Skor keyakinan baru naik setelah dikalibrasi dengan data penjualan nyata.
- Wilayah dengan sampel kecil (Maluku, Papua) lebih rentan berubah. Naikkan jumlah pembeli untuk hasil lebih stabil.
- Peta memakai bentuk wilayah yang disederhanakan.

## Struktur

```
app/            halaman + API (simulate, summary)
components/     Header, UploadStep, ArenaStep, ResultStep, MapView, PersonaModal, IndonesiaMap
lib/            personas, aggregate, llm, prompts, mock, data, rng, ui, image
data/           regions.json (demografi), names.json
scripts/        import-bps.mjs
```
