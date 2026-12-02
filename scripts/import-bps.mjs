#!/usr/bin/env node
/**
 * Perbarui data/regions.json dari tabel BPS yang diunduh sebagai CSV.
 *
 * Pemakaian:
 *   node scripts/import-bps.mjs --penduduk data/bps/penduduk-provinsi-2026.csv [--pengeluaran data/bps/pengeluaran-provinsi-2025.csv]
 *
 * Format CSV yang diterima (pemisah koma atau titik koma, baris judul bebas):
 *   kolom 1 = nama provinsi, kolom 2 = angka.
 *   - penduduk: jumlah penduduk (ribu jiwa atau jiwa, akan dinormalisasi ke juta)
 *   - pengeluaran: rata-rata pengeluaran per kapita sebulan (rupiah)
 */
import fs from 'node:fs';
import path from 'node:path';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, cur, i, arr) => (cur.startsWith('--') ? [...acc, [cur.slice(2), arr[i + 1]]] : acc), []),
);
const file = path.resolve('data/regions.json');
const data = JSON.parse(fs.readFileSync(file, 'utf8'));

const norm = (s) =>
  s
    .toLowerCase()
    .replace(/prov(insi)?\.?/g, '')
    .replace(/kep\.?/g, 'kepulauan')
    .replace(/[^a-z ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

function readCsv(p) {
  const text = fs.readFileSync(p, 'utf8');
  const rows = [];
  for (const line of text.split(/\r?\n/)) {
    const cells = line.split(/[;,\t]/).map((c) => c.replace(/"/g, '').trim());
    if (cells.length < 2) continue;
    const num = Number(cells[cells.length - 1].replace(/\./g, '').replace(',', '.'));
    if (!cells[0] || Number.isNaN(num)) continue;
    rows.push({ name: norm(cells[0]), value: num });
  }
  return rows;
}

const provinces = data.regions.flatMap((r) => r.provinces.map((p) => ({ region: r, prov: p })));
const find = (name) => provinces.find((x) => norm(x.prov.name) === name);

if (args.penduduk) {
  const rows = readCsv(args.penduduk);
  const max = Math.max(...rows.map((r) => r.value));
  const divisor = max > 1e6 ? 1e6 : max > 1e3 ? 1e3 : 1; // jiwa → juta, ribu → juta
  let hit = 0;
  for (const row of rows) {
    const m = find(row.name);
    if (m) {
      m.prov.population = Math.round((row.value / divisor) * 100) / 100;
      hit++;
    }
  }
  console.log(`Penduduk: ${hit} provinsi diperbarui.`);
}

if (args.pengeluaran) {
  const rows = readCsv(args.pengeluaran);
  const byRegion = {};
  for (const row of rows) {
    const m = find(row.name);
    if (!m) continue;
    const acc = (byRegion[m.region.id] ??= { sum: 0, w: 0 });
    acc.sum += row.value * m.prov.population;
    acc.w += m.prov.population;
  }
  for (const r of data.regions) {
    if (byRegion[r.id]?.w) r.spendingPerCapita = Math.round(byRegion[r.id].sum / byRegion[r.id].w);
  }
  console.log(`Pengeluaran: ${Object.keys(byRegion).length} wilayah diperbarui.`);
}

if (args.penduduk || args.pengeluaran) {
  data.meta.status = 'BPS (diimpor)';
  data.meta.importedAt = new Date().toISOString();
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
  console.log('Selesai: data/regions.json disimpan.');
} else {
  console.log('Tidak ada file. Contoh: node scripts/import-bps.mjs --penduduk data/bps/penduduk.csv');
}
