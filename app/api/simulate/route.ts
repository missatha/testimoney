import { NextResponse } from 'next/server';
import { sanitizeResult } from '@/lib/aggregate';
import { activeProvider, callLlm, extractJson } from '@/lib/llm';
import { mockCluster } from '@/lib/mock';
import { SYSTEM_CLUSTER, clusterPrompt } from '@/lib/prompts';
import type { Cluster, ClusterResult, ContentVersion, Persona, PersonaComment } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface Body {
  cluster: Cluster;
  samples: Persona[];
  versions: ContentVersion[];
}

interface RawAi {
  choice: ClusterResult['choice'];
  buy: ClusterResult['buy'];
  reasons: ClusterResult['reasons'];
  comments: { persona: number; choice: PersonaComment['choice']; text: string }[];
}

export async function POST(req: Request) {
  const body = (await req.json()) as Body;
  const { cluster, samples, versions } = body;
  if (!cluster || !Array.isArray(versions) || versions.length < 2) {
    return NextResponse.json({ error: 'Minimal 2 versi konten' }, { status: 400 });
  }
  const ids = versions.map((v) => v.id);

  if (activeProvider() === 'mock') {
    return NextResponse.json(mockCluster(cluster, samples, versions));
  }

  try {
    const text = await callLlm({
      system: SYSTEM_CLUSTER,
      text: clusterPrompt(cluster, samples, versions),
      images: versions.filter((v) => v.image).map((v) => v.image!),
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
          .map((c) => ({ personaId: Number(c.persona), choice: c.choice, text: c.text })),
        source: 'ai',
      },
      ids,
    );
    return NextResponse.json(result);
  } catch (err) {
    console.error('[simulate] AI gagal, pakai mode offline:', err);
    return NextResponse.json(mockCluster(cluster, samples, versions));
  }
}
