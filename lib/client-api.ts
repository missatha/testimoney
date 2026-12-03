/**
 * Pemanggilan API dari browser, dengan cadangan mode offline.
 * Di GitHub Pages (STATIC) semua langsung memakai mode offline karena tidak ada server.
 */
import { sanitizeResult } from './aggregate';
import { getLang } from './lang';
import { mockAsk, mockCluster, mockCritique, mockSummary } from './mock';
import type { Assignment, Cluster, ClusterResult, ContentVersion, Critique, Persona, Stats, Summary } from './types';

export const STATIC = process.env.NEXT_PUBLIC_STATIC === '1';

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...(body as object), lang: getLang() }) });
  if (!res.ok) throw new Error(await res.text());
  return res.json() as Promise<T>;
}

export async function getProvider(): Promise<string> {
  if (STATIC) return 'mock';
  try {
    const r = await fetch('/api/summary');
    return (await r.json()).provider ?? 'mock';
  } catch {
    return 'mock';
  }
}

export async function simulateCluster(cluster: Cluster, samples: Persona[], versions: ContentVersion[], moments: string[]): Promise<ClusterResult> {
  const ids = versions.map((v) => v.id);
  if (STATIC) return mockCluster(cluster, samples, versions, moments);
  try {
    return sanitizeResult(await post<ClusterResult>('/api/simulate', { cluster, samples, versions, moments }), ids);
  } catch (e) {
    console.error(e);
    return mockCluster(cluster, samples, versions, moments);
  }
}

export async function summarize(stats: Stats, versions: ContentVersion[], reasons: Record<string, string[]>): Promise<Summary> {
  if (STATIC) return mockSummary(stats, versions);
  try {
    return await post<Summary>('/api/summary', { stats, versions: versions.map(stripMedia), reasons });
  } catch {
    return mockSummary(stats, versions);
  }
}

export async function critique(
  stats: Stats,
  versions: ContentVersion[],
  reasons: Record<string, string[]>,
  comments: string[],
  moments: string[],
): Promise<Critique> {
  if (STATIC) return mockCritique(stats, versions);
  try {
    return await post<Critique>('/api/critic', { stats, versions, reasons, comments, moments });
  } catch {
    return mockCritique(stats, versions);
  }
}

export async function askPersona(args: {
  persona: Persona;
  regionName: string;
  versions: ContentVersion[];
  assignment?: Assignment;
  moments: string[];
  history: { role: 'user' | 'persona'; text: string }[];
  question: string;
}): Promise<string> {
  if (STATIC) return mockAsk(args.persona, args.assignment, args.versions, args.question);
  try {
    const r = await post<{ reply: string }>('/api/ask', { ...args, versions: args.versions.map(stripMedia) });
    return r.reply;
  } catch {
    return mockAsk(args.persona, args.assignment, args.versions, args.question);
  }
}

/** Buang gambar besar, tapi tetap tandai bahwa versi ini punya visual. */
function stripMedia(v: ContentVersion): ContentVersion {
  const { image, frames: _f, ...rest } = v;
  return { ...rest, image: image ? 'omitted' : undefined };
}
