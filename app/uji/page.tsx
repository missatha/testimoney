'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import ArenaStep from '@/components/ArenaStep';
import MapView from '@/components/MapView';
import PersonaModal from '@/components/PersonaModal';
import ResultStep from '@/components/ResultStep';
import SiteNav from '@/components/SiteNav';
import StrategyLab from '@/components/StrategyLab';
import UploadStep from '@/components/UploadStep';
import { assignCluster, computeStats } from '@/lib/aggregate';
import { critique as askCritic, getProvider, simulateCluster, summarize } from '@/lib/client-api';
import { AGE_BANDS, REGIONS } from '@/lib/data';
import { detectMoments, momentById } from '@/lib/moments';
import { buildPanel, samplePersonas } from '@/lib/personas';
import { predictReviews } from '@/lib/strategy';
import { useT } from '@/lib/i18n';
import { regionName } from '@/lib/labels';
import type { Assignment, Cluster, ClusterResult, ContentVersion, Critique, Persona, Stats, Summary, Target } from '@/lib/types';

type Step = 'upload' | 'arena' | 'result' | 'map' | 'lab';
const CONCURRENCY = 3; // fewer parallel AI calls = fewer "high demand" errors

const DEMO = {
  id: [
    { id: 'A', kind: 'photo', caption: 'Sambal bawang homemade, pedasnya nampol!', price: 25000 },
    { id: 'B', kind: 'photo', caption: '3 sendok, nasi sebakul habis. Sambal bawang asli tanpa pengawet.', price: 29000 },
  ] as ContentVersion[],
  en: [
    { id: 'A', kind: 'photo', caption: 'Homemade shallot sambal, seriously spicy!', price: 25000 },
    { id: 'B', kind: 'photo', caption: '3 spoons and a whole pot of rice is gone. Real shallot sambal, no preservatives.', price: 29000 },
  ] as ContentVersion[],
};
const isDemo = (vs: ContentVersion[]) =>
  vs.length === 2 && !vs.some((v) => v.image) && [DEMO.id, DEMO.en].some((d) => d.every((x, i) => x.caption === vs[i].caption && x.price === vs[i].price));

const STEPS: { id: Step; label: string; idn: string }[] = [
  { id: 'upload', label: '1 Upload', idn: '1 Unggah' },
  { id: 'arena', label: '2 Arena', idn: '2 Arena' },
  { id: 'result', label: '3 Results', idn: '3 Hasil' },
];

export default function UjiPage() {
  const { t, lang } = useT();
  const [step, setStep] = useState<Step>('upload');
  const [provider, setProvider] = useState('mock');
  const [aiError, setAiError] = useState<string | null>(null);
  const [versions, setVersions] = useState<ContentVersion[]>(DEMO.id);
  const [target, setTarget] = useState<Target>({ regionIds: [], ageBands: [], total: 1000, moments: [] });
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [clusters, setClusters] = useState<Cluster[]>([]);
  const [results, setResults] = useState<ClusterResult[]>([]);
  const [assignments, setAssignments] = useState<Map<number, Assignment>>(new Map());
  const [stats, setStats] = useState<Stats | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [critique, setCritique] = useState<Critique | null>(null);
  const [criticBusy, setCriticBusy] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const runId = useRef(0);
  const seed = useRef(2026);

  // Swap the sample captions when the language changes, but never touch the seller's own content.
  useEffect(() => {
    setVersions((vs) => (isDemo(vs) ? DEMO[lang] : vs));
  }, [lang]);

  useEffect(() => {
    getProvider().then(setProvider);
    setTarget((t) => ({ ...t, moments: detectMoments() }));
  }, []);

  const targetLabel = [
    target.regionIds.length
      ? target.regionIds.map((id) => regionName(REGIONS.find((r) => r.id === id) ?? { id, name: id })).join(' + ')
      : t('All Indonesia', 'Seluruh Indonesia'),
    target.ageBands.length
      ? `${t('age', 'usia')} ${target.ageBands.map((id) => AGE_BANDS.find((b) => b.id === id)?.label).join(', ')}`
      : t('all ages', 'semua usia'),
    ...target.moments.map((m) => {
      const x = momentById(m);
      return x ? t(x.labelEn, x.label) : m;
    }),
  ].join(' · ');

  const run = useCallback(
    async (vs: ContentVersion[] = versions) => {
      const myRun = ++runId.current;
      setAiError(null);
      const ids = vs.map((v) => v.id);
      const panel = buildPanel(target, seed.current);
      setPersonas(panel.personas);
      setClusters(panel.clusters);
      setResults([]);
      setAssignments(new Map());
      setStats(null);
      setSummary(null);
      setCritique(null);
      setStep('arena');
      window.scrollTo({ top: 0 });

      const queue: Cluster[] = [...panel.clusters].sort((a, b) => b.count - a.count);
      const allAssign = new Map<number, Assignment>();
      const allResults: ClusterResult[] = [];

      const worker = async () => {
        while (queue.length && runId.current === myRun) {
          const cluster = queue.shift()!;
          const started = Date.now();
          const result = await simulateCluster(cluster, samplePersonas(panel.personas, cluster.id), vs, target.moments);
          // Mode offline menjawab instan; beri jeda kecil supaya Arena tetap terasa hidup.
          if (result.source === 'mock') await new Promise((r) => setTimeout(r, Math.max(0, 500 - (Date.now() - started))));
          if (runId.current !== myRun) return;
          if (result.aiError) setAiError(result.aiError);
          assignCluster(panel.personas, result, ids).forEach((a, k) => allAssign.set(k, a));
          allResults.push(result);
          setAssignments(new Map(allAssign));
          setResults([...allResults]);
        }
      };
      await Promise.all(Array.from({ length: CONCURRENCY }, worker));
      if (runId.current !== myRun || allAssign.size === 0) return;

      const s = computeStats(panel.personas, allAssign, ids);
      setStats(s);
      const reasons: Record<string, string[]> = {};
      ids.forEach((id) => (reasons[id] = allResults.map((r) => r.reasons[id]).filter((x): x is string => Boolean(x))));
      const sm = await summarize(s, vs, reasons);
      if (runId.current === myRun) setSummary(sm);
    },
    [target, versions],
  );

  const callCritic = async () => {
    if (!stats) return;
    setCriticBusy(true);
    const ids = versions.map((v) => v.id);
    const reasons: Record<string, string[]> = {};
    ids.forEach((id) => (reasons[id] = results.map((r) => r.reasons[id]).filter((x): x is string => Boolean(x))));
    const byId = new Map(personas.map((p) => [p.id, p]));
    const comments = results
      .flatMap((r) => r.comments)
      .map((c) => {
        const p = byId.get(c.personaId);
        return p ? `${p.name}, ${p.age}, ${p.city} (${c.choice}): ${c.text}` : c.text;
      });
    setCritique(await askCritic(stats, versions, reasons, comments, target.moments));
    setCriticBusy(false);
  };

  const retestWithC = () => {
    if (!critique || !stats) return;
    const base = versions.find((v) => v.id === stats.winner)!;
    const c: ContentVersion = {
      id: 'C',
      kind: base.kind,
      image: base.image,
      frames: base.frames,
      durationSec: base.durationSec,
      caption: critique.versionC.caption,
      price: critique.versionC.price,
      visualTip: critique.versionC.visualTip,
      byCritic: true,
    };
    const next = [...versions.filter((v) => v.id !== 'C'), c];
    setVersions(next);
    seed.current += 1;
    run(next);
  };

  const selectedPersona = selected !== null ? personas.find((p) => p.id === selected) : undefined;
  const activeStep = step === 'map' || step === 'lab' ? 'result' : step;

  return (
    <>
      <SiteNav active="arena" />
      {aiError && provider !== 'mock' && (
        <div className="ai-warn" role="status">
          {t('Some shopper groups could not reach the AI and used offline mode instead. Details:', 'Sebagian kelompok warga gagal terhubung ke AI, jadi memakai mode offline. Detail:')} <code>{aiError}</code>
        </div>
      )}
      <div className="subbar">
        <nav aria-label={t('Steps', 'Langkah')} className="steps">
          {STEPS.map((s) => (
            <span key={s.id} className={`step ${s.id === activeStep ? 'on' : ''}`} aria-current={s.id === activeStep ? 'step' : undefined}>
              {t(s.label, s.idn)}
            </span>
          ))}
        </nav>
        <span className={`mode ${provider !== 'mock' ? 'ai' : ''}`} title={t('Simulation source', 'Sumber simulasi')}>
          {provider === 'mock' ? t('Offline mode', 'Mode offline') : `AI: ${provider}`}
        </span>
      </div>
      {step === 'upload' && <UploadStep versions={versions} setVersions={setVersions} target={target} setTarget={setTarget} onStart={() => run()} />}
      {step === 'arena' && (
        <ArenaStep
          personas={personas}
          assignments={assignments}
          results={results}
          versions={versions}
          targetLabel={targetLabel}
          ready={Boolean(stats && summary)}
          onResult={() => setStep('result')}
          onPersona={setSelected}
        />
      )}
      {step === 'result' && stats && summary && (
        <ResultStep
          stats={stats}
          summary={summary}
          versions={versions}
          targetLabel={targetLabel}
          critique={critique}
          criticBusy={criticBusy}
          onCritic={callCritic}
          onRetestC={retestWithC}
          onMap={() => setStep('map')}
          onLab={() => {
            setStep('lab');
            window.scrollTo({ top: 0 });
          }}
          reviews={predictReviews(results, personas, assignments)}
          onRestart={() => setStep('upload')}
          onRerun={() => {
            seed.current += 1;
            run();
          }}
        />
      )}
      {step === 'map' && stats && <MapView stats={stats} versions={versions} onBack={() => setStep('result')} />}
      {step === 'lab' && stats && (
        <StrategyLab
          stats={stats}
          versions={versions}
          clusters={clusters}
          personas={personas}
          assignments={assignments}
          results={results}
          moments={target.moments}
          onBack={() => setStep('result')}
        />
      )}
      {selectedPersona && (
        <PersonaModal
          persona={selectedPersona}
          assignment={assignments.get(selectedPersona.id)}
          result={results.find((r) => r.clusterId === selectedPersona.clusterId)}
          versions={versions}
          moments={target.moments}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
