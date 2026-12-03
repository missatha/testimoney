import { NextResponse } from 'next/server';
import { setLang, type Lang } from '@/lib/lang';
import { activeProvider, callLlm, extractJson } from '@/lib/llm';
import { mockSummary } from '@/lib/mock';
import { SYSTEM_SUMMARY, langRule, summaryPrompt } from '@/lib/prompts';
import type { ContentVersion, Stats, Summary } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 60;

interface Body {
  stats: Stats;
  versions: ContentVersion[];
  reasons: Record<string, string[]>;
}

export async function POST(req: Request) {
  const { stats, versions, reasons, lang = 'en' } = (await req.json()) as Body & { lang?: Lang };
  setLang(lang);
  // Ringkasan tidak perlu gambar: cukup teks supaya cepat dan murah.
  const textOnly = versions.map(({ image: _image, frames: _frames, ...v }) => v);

  if (activeProvider() === 'mock') return NextResponse.json(mockSummary(stats, versions));

  try {
    const text = await callLlm({ system: SYSTEM_SUMMARY + langRule(), text: summaryPrompt(stats, textOnly, reasons), maxTokens: 600 });
    const raw = extractJson<Omit<Summary, 'source'>>(text);
    const summary: Summary = {
      headline: String(raw.headline || ''),
      reasons: (raw.reasons || []).slice(0, 3).map(String),
      suggestions: (raw.suggestions || []).slice(0, 3).map(String),
      source: 'ai',
    };
    return NextResponse.json(summary);
  } catch (err) {
    setLang(lang);
    console.error('[summary] AI gagal, pakai mode offline:', err);
    return NextResponse.json(mockSummary(stats, versions));
  }
}

export async function GET() {
  return NextResponse.json({ provider: activeProvider() });
}
