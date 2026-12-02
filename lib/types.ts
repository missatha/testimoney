export type VersionId = 'A' | 'B' | 'C';
export type Choice = VersionId | 'skip';

export interface ContentVersion {
  id: VersionId;
  caption: string;
  price: number; // rupiah
  image?: string; // data URL (JPEG, sudah diperkecil di browser)
}

export type IncomeTier = 'rendah' | 'menengah' | 'atas';

export interface Persona {
  id: number;
  name: string;
  gender: 'L' | 'P';
  age: number;
  ageBand: string;
  regionId: string;
  province: string;
  city: string;
  incomeTier: IncomeTier;
  clusterId: string;
}

/** Sekelompok persona dengan wilayah dan rentang usia yang sama. Satu panggilan AI per kluster. */
export interface Cluster {
  id: string;
  regionId: string;
  regionName: string;
  ageBand: string;
  count: number;
  maleShare: number;
  incomeMix: Record<IncomeTier, number>;
  spendingPerCapita: number;
  internetRate: number;
  flavor: string;
  cities: string[];
}

export interface Target {
  regionIds: string[]; // kosong = seluruh Indonesia
  ageBands: string[]; // kosong = semua usia
  total: number;
}

export interface PersonaComment {
  personaId: number;
  choice: Choice;
  text: string;
}

export interface ClusterResult {
  clusterId: string;
  /** Proporsi yang memilih tiap versi atau melewati. Jumlahnya 1. */
  choice: Partial<Record<Choice, number>>;
  /** Dari yang memilih versi itu, berapa persen yang lanjut beli. */
  buy: Partial<Record<VersionId, number>>;
  reasons: Partial<Record<VersionId, string>>;
  comments: PersonaComment[];
  source: 'ai' | 'mock';
}

export interface Assignment {
  choice: Choice;
  bought: boolean;
}

export interface VersionStats {
  id: VersionId;
  chosen: number;
  bought: number;
  chooseRate: number;
  buyRate: number;
}

export interface RegionStats {
  regionId: string;
  regionName: string;
  total: number;
  versions: VersionStats[];
  winner: VersionId | 'seri';
  winnerShare: number; // porsi pembelian milik pemenang
}

export interface Stats {
  total: number;
  versions: VersionStats[];
  skipped: number;
  winner: VersionId;
  multiplier: number;
  regions: RegionStats[];
}

export interface Summary {
  headline: string;
  reasons: string[];
  suggestions: string[];
  source: 'ai' | 'mock';
}
