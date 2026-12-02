'use client';

export type Step = 'upload' | 'arena' | 'result' | 'map';

const STEPS: { id: Step; label: string }[] = [
  { id: 'upload', label: '1 Unggah' },
  { id: 'arena', label: '2 Arena' },
  { id: 'result', label: '3 Hasil' },
];

export default function Header({ step, provider }: { step: Step; provider: string }) {
  const active = step === 'map' ? 'result' : step;
  return (
    <header className="topbar">
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
        <div className="logo">
          Testi<span>money</span>
        </div>
        <div className="tagline">testimoni dulu, cuan kemudian</div>
      </div>
      <nav aria-label="Langkah" className="steps">
        {STEPS.map((s) => (
          <span key={s.id} className={`step ${s.id === active ? 'on' : ''}`} aria-current={s.id === active ? 'step' : undefined}>
            {s.label}
          </span>
        ))}
      </nav>
      <span className={`mode ${provider !== 'mock' ? 'ai' : ''}`} title="Sumber simulasi">
        {provider === 'mock' ? 'Mode offline' : `AI: ${provider}`}
      </span>
    </header>
  );
}
