import { REGIONS } from './data';
import { apportion, hashString, makeRng } from './rng';
import type { Assignment, Choice, ClusterResult, Confidence, Persona, RegionStats, Stats, VersionId, VersionStats } from './types';

/** Normalisasi hasil AI supaya porsi pilihan selalu berjumlah 1 dan angka beli di rentang 0–1. */
export function sanitizeResult(r: ClusterResult, ids: VersionId[]): ClusterResult {
  const keys: Choice[] = [...ids, 'skip'];
  const raw = keys.map((k) => Math.max(0, Number(r.choice?.[k]) || 0));
  const sum = raw.reduce((a, b) => a + b, 0) || 1;
  const choice: Partial<Record<Choice, number>> = {};
  keys.forEach((k, i) => (choice[k] = raw[i] / sum));
  const buy: Partial<Record<VersionId, number>> = {};
  ids.forEach((id) => (buy[id] = Math.min(1, Math.max(0, Number(r.buy?.[id]) || 0))));
  return { ...r, choice, buy, reasons: r.reasons ?? {}, comments: Array.isArray(r.comments) ? r.comments : [] };
}

/** Bagikan pilihan ke tiap persona di kluster sesuai porsi hasil simulasi. */
export function assignCluster(personas: Persona[], result: ClusterResult, ids: VersionId[]): Map<number, Assignment> {
  const members = personas
    .filter((p) => p.clusterId === result.clusterId)
    .sort((a, b) => hashString(String(a.id)) - hashString(String(b.id)));
  const keys: Choice[] = [...ids, 'skip'];
  const counts = apportion(members.length, keys.map((k) => result.choice[k] ?? 0));
  const out = new Map<number, Assignment>();

  // Persona yang diberi suara AI harus konsisten dengan komentarnya.
  const voiced = new Map(result.comments.map((c) => [c.personaId, c.choice]));
  const queue = [...members.filter((m) => !voiced.has(m.id))];
  const remaining = [...counts];
  members.forEach((m) => {
    const c = voiced.get(m.id);
    const idx = c ? keys.indexOf(c) : -1;
    if (idx >= 0 && remaining[idx] > 0) {
      remaining[idx]--;
      out.set(m.id, { choice: c as Choice, bought: false });
    } else if (c) {
      queue.push(m);
    }
  });
  let qi = 0;
  keys.forEach((k, i) => {
    for (let n = 0; n < remaining[i] && qi < queue.length; n++) out.set(queue[qi++].id, { choice: k, bought: false });
  });

  ids.forEach((id) => {
    const chosen = members.filter((m) => out.get(m.id)?.choice === id);
    const buyers = Math.round(chosen.length * (result.buy[id] ?? 0));
    chosen.slice(0, buyers).forEach((m) => (out.get(m.id)!.bought = true));
  });
  return out;
}

function versionStats(list: Assignment[], ids: VersionId[]): VersionStats[] {
  const total = list.length || 1;
  return ids.map((id) => {
    const chosen = list.filter((a) => a.choice === id).length;
    const bought = list.filter((a) => a.choice === id && a.bought).length;
    return { id, chosen, bought, chooseRate: chosen / total, buyRate: bought / total };
  });
}

export function computeStats(personas: Persona[], assignments: Map<number, Assignment>, ids: VersionId[]): Stats {
  const done = personas.filter((p) => assignments.has(p.id));
  const all = done.map((p) => assignments.get(p.id)!);
  const versions = versionStats(all, ids);
  const sorted = [...versions].sort((a, b) => b.bought - a.bought || b.chosen - a.chosen);
  const winner = sorted[0].id;
  const multiplier = sorted[1] && sorted[1].bought > 0 ? sorted[0].bought / sorted[1].bought : sorted[0].bought > 0 ? 2 : 1;

  const regions: RegionStats[] = REGIONS.map((r): RegionStats => {
    const list = done.filter((p) => p.regionId === r.id).map((p) => assignments.get(p.id)!);
    const vs = versionStats(list, ids);
    const totalBought = vs.reduce((a, v) => a + v.bought, 0);
    const top = [...vs].sort((a, b) => b.bought - a.bought || b.chosen - a.chosen);
    const share = totalBought ? top[0].bought / totalBought : 0;
    const tie = !totalBought || (top[1] && top[0].bought === top[1].bought);
    return {
      regionId: r.id,
      regionName: r.name,
      total: list.length,
      versions: vs,
      winner: tie ? 'seri' : top[0].id,
      winnerShare: share,
    };
  }).filter((r) => r.total > 0);

  return {
    total: all.length,
    versions,
    skipped: all.filter((a) => a.choice === 'skip').length,
    winner,
    multiplier,
    regions,
    confidence: bootstrap(all, ids, winner),
  };
}

/**
 * Rentang keyakinan dengan bootstrap: ambil ulang panel secara acak 300 kali,
 * lalu hitung seberapa sering pemenangnya tetap sama dan rentang 90% tingkat belinya.
 */
export function bootstrap(all: Assignment[], ids: VersionId[], winner: VersionId, rounds = 300): Confidence {
  const n = all.length;
  if (!n) return { winRate: 0, low: 0, high: 0 };
  const rng = makeRng(n * 31 + ids.length);
  let same = 0;
  const rates: number[] = [];
  for (let r = 0; r < rounds; r++) {
    const bought: Record<string, number> = {};
    for (let k = 0; k < n; k++) {
      const a = all[Math.floor(rng() * n)];
      if (a.bought && a.choice !== 'skip') bought[a.choice] = (bought[a.choice] ?? 0) + 1;
    }
    let top: string = ids[0];
    ids.forEach((id) => {
      if ((bought[id] ?? 0) > (bought[top] ?? 0)) top = id;
    });
    if (top === winner) same++;
    rates.push((bought[winner] ?? 0) / n);
  }
  rates.sort((a, b) => a - b);
  return { winRate: same / rounds, low: rates[Math.floor(rounds * 0.05)], high: rates[Math.floor(rounds * 0.95)] };
}
