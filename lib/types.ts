export type VersionId = 'A' | 'B' | 'C';
export type Choice = VersionId | 'skip';
export type ContentKind = 'photo' | 'poster' | 'packaging' | 'video';

export interface ContentVersion {
  id: VersionId;
  kind: ContentKind;
  caption: string;
  price: number; // rupiah
  image?: string; // gambar utama (data URL JPEG)
  frames?: string[]; // potongan gambar video, berurutan
  durationSec?: number;
  fileName?: string;
  /** Measured look of the main image (0–1), computed in the browser. */
  look?: { brightness: number; contrast: number; colorfulness: number };
  /** Catatan visual dari Critic untuk versi buatan agen. */
  visualTip?: string;
  byCritic?: boolean;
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
  occupation: string;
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
  moments: string[];
}

export interface PersonaComment {
  personaId: number;
  choice: Choice;
  text: string;
  /** Isi kepala 3 tahap: lihat → timbang → putuskan. */
  thoughts?: string[];
}

export interface ClusterResult {
  clusterId: string;
  choice: Partial<Record<Choice, number>>;
  buy: Partial<Record<VersionId, number>>;
  reasons: Partial<Record<VersionId, string>>;
  comments: PersonaComment[];
  source: 'ai' | 'mock';
  /** Set when the AI call failed and the server fell back to offline mode. */
  aiError?: string;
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
  winnerShare: number;
}

export interface Confidence {
  /** Porsi simulasi ulang (bootstrap) yang pemenangnya sama. */
  winRate: number;
  /** Rentang 90% tingkat beli pemenang. */
  low: number;
  high: number;
}

export interface Stats {
  total: number;
  versions: VersionStats[];
  skipped: number;
  winner: VersionId;
  multiplier: number;
  regions: RegionStats[];
  confidence?: Confidence;
}

export interface Summary {
  headline: string;
  reasons: string[];
  suggestions: string[];
  source: 'ai' | 'mock';
}

export interface ClaimFlag {
  versionId: VersionId;
  phrase: string;
  note: string;
}

export interface Critique {
  notes: string[];
  risks: ClaimFlag[];
  versionC: { caption: string; price: number; visualTip: string };
  source: 'ai' | 'mock';
}
