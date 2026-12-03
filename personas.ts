import { AGE_BANDS, META, NAMES, REGIONS, regionPopulation } from './data';
import { apportion, makeRng, pickWeighted } from './rng';
import type { Cluster, IncomeTier, Persona, Target } from './types';

const TIERS: IncomeTier[] = ['rendah', 'menengah', 'atas'];

/** Pekerjaan perkiraan, hanya untuk memberi warna pada persona (bukan data statistik). */
function occupationFor(rng: () => number, age: number, gender: 'L' | 'P', regionId: string, tier: IncomeTier): string {
  if (age <= 22 && rng() < 0.6) return 'mahasiswa';
  if (age >= 58) return 'pensiunan';
  const pool: string[] = ['karyawan swasta', 'pedagang', 'wirausaha kecil'];
  if (tier !== 'atas') pool.push(gender === 'L' ? 'ojol' : 'ibu rumah tangga', 'buruh pabrik');
  if (tier === 'atas') pool.push('PNS', 'pegawai kantoran');
  if (regionId !== 'jawa') pool.push(rng() < 0.5 ? 'petani' : 'nelayan');
  pool.push('guru');
  return pool[Math.floor(rng() * pool.length)];
}

/** Komposisi pendapatan digeser sesuai rasio pengeluaran wilayah terhadap rata-rata nasional. */
export function incomeMixFor(spending: number): Record<IncomeTier, number> {
  const ratio = spending / META.nationalSpendingPerCapita;
  const raw = [0.4 / Math.pow(ratio, 1.5), 0.45, 0.15 * Math.pow(ratio, 1.5)];
  const sum = raw.reduce((a, b) => a + b, 0);
  return { rendah: raw[0] / sum, menengah: raw[1] / sum, atas: raw[2] / sum };
}

/**
 * Bangun panel pembeli sintetis.
 * Bobot tiap sel (wilayah × usia) = penduduk × porsi usia × tingkat internet × faktor belanja online usia.
 * Artinya panel mewakili orang yang realistis belanja online, bukan seluruh penduduk.
 */
export function buildPanel(target: Target, seed = 2026): { personas: Persona[]; clusters: Cluster[] } {
  const rng = makeRng(seed);
  const regions = target.regionIds.length ? REGIONS.filter((r) => target.regionIds.includes(r.id)) : REGIONS;
  const bands = target.ageBands.length ? AGE_BANDS.filter((b) => target.ageBands.includes(b.id)) : AGE_BANDS;

  const cells = regions.flatMap((r) =>
    bands.map((b) => ({
      region: r,
      band: b,
      weight: regionPopulation(r) * b.share * r.internetRate * b.onlineFactor,
    })),
  );
  const counts = apportion(target.total, cells.map((c) => c.weight));

  const personas: Persona[] = [];
  const clusters: Cluster[] = [];
  let id = 0;

  cells.forEach((cell, i) => {
    const n = counts[i];
    if (n <= 0) return;
    const { region, band } = cell;
    const clusterId = `${region.id}__${band.id}`;
    const incomeMix = incomeMixFor(region.spendingPerCapita);
    const cities = new Set<string>();

    for (let k = 0; k < n; k++) {
      const gender: 'L' | 'P' = rng() < META.maleShare ? 'L' : 'P';
      const prov = pickWeighted(rng, region.provinces, region.provinces.map((p) => p.population));
      const city = prov.cities[Math.floor(rng() * prov.cities.length)];
      cities.add(city);
      const tier = pickWeighted(rng, TIERS, TIERS.map((t) => incomeMix[t]));
      const names = NAMES[gender];
      const age = band.min + Math.floor(rng() * (band.max - band.min + 1));
      personas.push({
        id: id++,
        name: names[Math.floor(rng() * names.length)],
        gender,
        age,
        occupation: occupationFor(rng, age, gender, region.id, tier),
        ageBand: band.id,
        regionId: region.id,
        province: prov.name,
        city,
        incomeTier: tier,
        clusterId,
      });
    }

    clusters.push({
      id: clusterId,
      regionId: region.id,
      regionName: region.name,
      ageBand: band.label,
      count: n,
      maleShare: META.maleShare,
      incomeMix,
      spendingPerCapita: region.spendingPerCapita,
      internetRate: region.internetRate,
      flavor: region.flavor,
      cities: Array.from(cities).slice(0, 6),
    });
  });

  // Acak urutan supaya di Arena warna dari berbagai wilayah bercampur.
  for (let i = personas.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [personas[i], personas[j]] = [personas[j], personas[i]];
  }
  return { personas, clusters };
}

/** Ambil beberapa persona contoh dari satu kluster untuk diberi suara oleh AI. */
export function samplePersonas(personas: Persona[], clusterId: string, n = 6): Persona[] {
  const inCluster = personas.filter((p) => p.clusterId === clusterId);
  const step = Math.max(1, Math.floor(inCluster.length / n));
  const out: Persona[] = [];
  for (let i = 0; i < inCluster.length && out.length < n; i += step) out.push(inCluster[i]);
  return out;
}
