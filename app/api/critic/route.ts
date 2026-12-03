import { NextResponse } from 'next/server';
import { setLang, type Lang } from '@/lib/lang';
import { checkClaims } from '@/lib/claims';
import { activeProvider, callLlm, extractJson } from '@/lib/llm';
import { mockCritique } from '@/lib/mock';
import { SYSTEM_CRITIC, langRule, criticPrompt, imagesOf } from '@/lib/prompts';
import type { ContentVersion, Critique, Stats } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface Body {
  stats: Stats;
  versions: ContentVersion[];
  reasons: Record<string, string[]>;
  comments: string[];
  moments?: string[];
}

export async function POST(req: Request) {
  const { stats, versions, reasons, comments, moments = [], lang = 'en' } = (await req.json()) as Body & { lang?: Lang };
  setLang(lang);
  if (activeProvider() === 'mock') return NextResponse.json(mockCritique(stats, versions));
  try {
    const text = await callLlm({
      system: SYSTEM_CRITIC + langRule(),
      text: criticPrompt(stats, versions, reasons, comments, moments),
      images: versions.flatMap(imagesOf),
      maxTokens: 800,
    });
    setLang(lang);
    const raw = extractJson<{ notes: string[]; versionC: Critique['versionC'] }>(text);
    const fallback = mockCritique(stats, versions);
    const critique: Critique = {
      notes: (raw.notes ?? []).slice(0, 4).map(String),
      // Cek klaim selalu memakai aturan tetap supaya konsisten dan bisa dijelaskan.
      risks: checkClaims(versions),
      versionC: {
        caption: String(raw.versionC?.caption ?? fallback.versionC.caption).slice(0, 160),
        price: Math.round(Number(raw.versionC?.price) || fallback.versionC.price),
        visualTip: String(raw.versionC?.visualTip ?? fallback.versionC.visualTip),
      },
      source: 'ai',
    };
    return NextResponse.json(critique);
  } catch (err) {
    setLang(lang);
    console.error('[critic] AI gagal, pakai mode offline:', err);
    return NextResponse.json(mockCritique(stats, versions));
  }
}
