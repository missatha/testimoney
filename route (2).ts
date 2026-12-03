import { NextResponse } from 'next/server';
import { setLang, type Lang } from '@/lib/lang';
import { activeProvider, callLlm } from '@/lib/llm';
import { mockAsk } from '@/lib/mock';
import { SYSTEM_ASK, langRule, askPrompt } from '@/lib/prompts';
import type { Assignment, ContentVersion, Persona } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 30;

interface Body {
  persona: Persona;
  regionName: string;
  versions: ContentVersion[];
  assignment?: Assignment;
  moments?: string[];
  history: { role: 'user' | 'persona'; text: string }[];
  question: string;
}

export async function POST(req: Request) {
  const b = (await req.json()) as Body & { lang?: Lang };
  setLang(b.lang ?? 'id');
  const question = String(b.question || '').slice(0, 300);
  if (!question) return NextResponse.json({ error: 'Pertanyaan kosong' }, { status: 400 });
  if (activeProvider() === 'mock') return NextResponse.json({ reply: mockAsk(b.persona, b.assignment, b.versions, question) });
  try {
    const reply = await callLlm({
      system: SYSTEM_ASK + langRule(),
      text: askPrompt(b.persona, b.regionName, b.versions, b.assignment, b.moments ?? [], (b.history ?? []).slice(-6), question),
      maxTokens: 220,
    });
    return NextResponse.json({ reply: reply.trim() });
  } catch (err) {
    setLang(b.lang ?? 'id');
    console.error('[ask] AI gagal, pakai mode offline:', err);
    return NextResponse.json({ reply: mockAsk(b.persona, b.assignment, b.versions, question) });
  }
}
