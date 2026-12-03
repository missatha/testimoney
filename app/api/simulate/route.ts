import { NextResponse } from 'next/server';
import { setLang, type Lang } from '@/lib/lang';
import { sanitizeResult } from '@/lib/aggregate';
import { activeProvider, callLlm, extractJson } from '@/lib/llm';
import { mockCluster } from '@/lib/mock';
import { SYSTEM_CLUSTER, langRule, clusterPrompt, imagesOf } from '@/lib/prompts';
import type { Cluster, ClusterResult, ContentVersion, Persona, PersonaComment } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface Body {
  cluster: Cluster;
  samples: Persona[];
  versions: ContentVersion[];
  moments?: string[];
}

interface RawAi {
  choice: ClusterResult['choice'];
  buy: ClusterResult['buy'];
  reasons: ClusterResult['reasons'];
  comments: { persona: number; choice: PersonaComment['choice']; text: string; thoughts?: string[] }[];
}

export async function POST(req: Request) {
  const { cluster, samples, versions, moments = [], lang = 'id' } = (await req.json()) as Body & { lang?: Lang };
  setLang(lang);
  if (!cluster || !Array.isArray(versions) || versions.length < 2) {
    return NextResponse.json({ error: 'Minimal 2 versi konten' }, { status: 400 });
  }
  const ids = versions.map((v) => v.id);
  if (activeProvider() === 'mock') return NextResponse.json(mockCluster(cluster, samples, versions, moments));

  try {
    const text = await callLlm({
      system: SYSTEM_CLUSTER + langRule(),
      text: clusterPrompt(cluster, samples, versions, moments),
      images: versions.flatMap(imagesOf),
      maxTokens: 1200,
    });
    const raw = extractJson<RawAi>(text);
    const sampleIds = new Set(samples.map((s) => s.id));
    const result: ClusterResult = sanitizeResult(
      {
        clusterId: cluster.id,
        choice: raw.choice,
        buy: raw.buy,
        reasons: raw.reasons,
        comments: (raw.comments ?? [])
          .filter((c) => sampleIds.has(Number(c.persona)) && typeof c.text === 'string')
          .slice(0, 4)
          .map((c) => ({
            personaId: Number(c.persona),
            choice: c.choice,
            text: c.text,
            thoughts: Array.isArray(c.thoughts) ? c.thoughts.slice(0, 3).map(String) : undefined,
          })),
        source: 'ai',
      },
      ids,
    );
    return NextResponse.json(result);
  } catch (err) {
    setLang(lang);
    console.error('[simulate] AI gagal, pakai mode offline:', err);
    return NextResponse.json({ ...mockCluster(cluster, samples, versions, moments), aiError: String(err instanceof Error ? err.message : err).slice(0, 240) });
  }
}
