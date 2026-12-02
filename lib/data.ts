import regionsData from '@/data/regions.json';
import namesData from '@/data/names.json';

export interface ProvinceData {
  name: string;
  population: number; // juta jiwa
  cities: string[];
}
export interface RegionData {
  id: string;
  name: string;
  spendingPerCapita: number;
  internetRate: number;
  flavor: string;
  provinces: ProvinceData[];
}
export interface AgeBandData {
  id: string;
  label: string;
  min: number;
  max: number;
  share: number;
  onlineFactor: number;
}

export const META = regionsData.meta;
export const REGIONS: RegionData[] = regionsData.regions;
export const AGE_BANDS: AgeBandData[] = regionsData.ageBands;
export const NAMES: { L: string[]; P: string[] } = namesData;

export function regionById(id: string): RegionData {
  const r = REGIONS.find((x) => x.id === id);
  if (!r) throw new Error(`Wilayah tidak dikenal: ${id}`);
  return r;
}

export function regionPopulation(r: RegionData): number {
  return r.provinces.reduce((a, p) => a + p.population, 0);
}

export function formatRupiah(n: number): string {
  return 'Rp' + Math.round(n).toLocaleString('id-ID');
}
