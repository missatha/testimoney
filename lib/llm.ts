/**
 * Lapisan AI yang bisa berganti penyedia lewat .env.
 * LLM_PROVIDER = mock | anthropic | openai | gemini
 * Semua panggilan memakai fetch biasa, jadi tidak perlu SDK tambahan.
 */

export type Provider = 'mock' | 'anthropic' | 'openai' | 'gemini';

const DEFAULT_MODEL: Record<Exclude<Provider, 'mock'>, string> = {
  anthropic: 'claude-haiku-5-5',
  openai: 'gpt-4o-mini',
  gemini: 'gemini-3.5-flash-lite',
};

export function activeProvider(): Provider {
  const p = (process.env.LLM_PROVIDER || 'mock').toLowerCase() as Provider;
  if (p === 'anthropic' && process.env.ANTHROPIC_API_KEY) return p;
  if (p === 'openai' && process.env.OPENAI_API_KEY) return p;
  if (p === 'gemini' && process.env.GEMINI_API_KEY) return p;
  return 'mock';
}

export interface LlmRequest {
  system: string;
  text: string;
  images?: string[]; // data URL
  maxTokens?: number;
}

function parseDataUrl(url: string): { mime: string; data: string } {
  const m = /^data:([^;]+);base64,(.*)$/.exec(url);
  if (!m) throw new Error('Format gambar tidak valid');
  return { mime: m[1], data: m[2] };
}

/**
 * Calls the model, retrying temporary failures (rate limits, "high demand", server errors) with backoff.
 * Permanent errors (bad key, unknown model) are thrown right away.
 */
export async function callLlm(req: LlmRequest): Promise<string> {
  const delays = [1200, 3000, 6000];
  for (let attempt = 0; ; attempt++) {
    try {
      return await callOnce(req);
    } catch (err) {
      const msg = String(err instanceof Error ? err.message : err);
      const temporary = / (429|500|502|503|504):/.test(msg) || /overloaded|high demand|UNAVAILABLE|RESOURCE_EXHAUSTED/i.test(msg);
      if (!temporary || attempt >= delays.length) throw err;
      await new Promise((r) => setTimeout(r, delays[attempt] + Math.random() * 500));
    }
  }
}

async function callOnce(req: LlmRequest): Promise<string> {
  const provider = activeProvider();
  const model = process.env.LLM_MODEL || (provider !== 'mock' ? DEFAULT_MODEL[provider] : '');
  const images = req.images ?? [];
  const maxTokens = req.maxTokens ?? 900;

  if (provider === 'anthropic') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        system: req.system,
        messages: [
          {
            role: 'user',
            content: [
              ...images.map((u) => {
                const { mime, data } = parseDataUrl(u);
                return { type: 'image', source: { type: 'base64', media_type: mime, data } };
              }),
              { type: 'text', text: req.text },
            ],
          },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Anthropic ${res.status}: ${await res.text()}`);
    const json = await res.json();
    return (json.content ?? []).map((c: { text?: string }) => c.text ?? '').join('');
  }

  if (provider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: req.system },
          {
            role: 'user',
            content: [
              ...images.map((u) => ({ type: 'image_url', image_url: { url: u } })),
              { type: 'text', text: req.text },
            ],
          },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI ${res.status}: ${await res.text()}`);
    const json = await res.json();
    return json.choices?.[0]?.message?.content ?? '';
  }

  if (provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY! },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: req.system }] },
        contents: [
          {
            role: 'user',
            parts: [
              ...images.map((u) => {
                const { mime, data } = parseDataUrl(u);
                return { inline_data: { mime_type: mime, data } };
              }),
              { text: req.text },
            ],
          },
        ],
        // Flash models "think" by default and those tokens count toward maxOutputTokens; turn thinking off so the JSON is not cut off.
        generationConfig: {
          responseMimeType: 'application/json',
          maxOutputTokens: Math.max(maxTokens, 4096),
          // Only 2.5 models take a thinking budget; newer models use their own defaults.
          ...(model.includes('2.5') ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
        },
      }),
    });
    if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
    const json = await res.json();
    return json.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
  }

  throw new Error('Mode mock tidak memanggil AI');
}

/** Ambil objek JSON pertama dari teks jawaban model. */
export function extractJson<T>(text: string): T {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('Jawaban AI tidak berisi JSON');
  return JSON.parse(text.slice(start, end + 1)) as T;
}
