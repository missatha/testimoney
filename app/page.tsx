'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import ArenaStep from '@/components/ArenaStep';
import Header, { type Step } from '@/components/Header';
import MapView from '@/components/MapView';
import PersonaModal from '@/components/PersonaModal';
import ResultStep from '@/components/ResultStep';
import UploadStep from '@/components/UploadStep';
import { assignCluster, computeStats, sanitizeResult } from '@/lib/aggregate';
import { AGE_BANDS, REGIONS } from '@/lib/data';
import { mockCluster, mockSummary } from '@/lib/mock';
import { buildPanel, samplePersonas } from '@/lib/personas';
import type { Assignment, Cluster, ClusterResult, ContentVersion, Persona, Stats, Summary, Target } from '@/lib/types';

const CONCURRENCY = 4;
/** true saat dibangun untuk GitHub Pages: tidak ada server, simulasi jalan di browser. */
const STATIC = process.env.NEXT_PUBLIC_STATIC === '1';

const DEMO_VERSIONS: ContentVersion[] = [
  { id: 'A', caption: 'Sambal bawang homemade, pedasnya nampol!', price: 25000 },
  { id: 'B', caption: '3 sendok, nasi sebakul habis. Sambal bawang asli tanpa pengawet.', price: 29000 },
];

export default function Home() {
  const [step, setStep] = useState<Step>('upload');
  const [provider, setProvider] = useState('mock');
  const [versions, setVersions] = useState<ContentVersion[]>(DEMO_VERSIONS);
  const [target, setTarget] = useState<Target>({ regionIds: [], ageBands: [], total: 1000 });
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [results, setResults] = useState<ClusterResult[]>([]);
  const [assignments, setAssignments] = useState<Map<number, Assignment>>(new Map());
  const [stats, setStats] = useState<Stats | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const runId = useRef(0);
  const seed = useRef(2026);

  useEffect(() => {
    if (STATIC) return;
    fetch('/api/summary')
      .then((r) => r.json())
      .then((j) => setProvider(j.provider ?? 'mock'))
      .catch(() => setProvider('mock'));
  }, []);

  const targetLabel = [
    target.regionIds.length ? target.regionIds.map((id) => REGIONS.find((r) => r.id === id)?.name).join(' + ') : 'Seluruh Indonesia',
    target.ageBands.length ? `usia ${target.ageBands.map((id) => AGE_BANDS.find((b) => b.id === id)?.label).join(', ')}` : 'semua usia',
  ].join(' · ');

  const run = useCallback(async () => {
    const myRun = ++runId.current;
    const ids = versions.map((v) => v.id);
    const panel = buildPanel(target, seed.current);
    setPersonas(panel.personas);
    setResults([]);
    setAssignments(new Map());
    setStats(null);
    setSummary(null);
    setStep('arena');
    window.scrollTo({ top: 0 });

    // Kluster besar dulu supaya Arena cepat terisi.
    const queue: Cluster[] = [...panel.clusters].sort((a, b) => b.count - a.count);
    const allAssign = new Map<number, Assignment>();
    const allResults: ClusterResult[] = [];

    const worker = async () => {
      while (queue.length && runId.current === myRun) {
        const cluster = queue.shift()!;
        const started = Date.now();
        let result: ClusterResult;
        try {
          if (STATIC) {
            result = mockCluster(cluster, samplePersonas(panel.personas, cluster.id), versions);
          } else {
          const res = await fetch('/api/simulate', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ cluster, samples: samplePersonas(panel.personas, cluster.id), versions }),
          });
          if (!res.ok) throw new Error(await res.text());
          result = sanitizeResult(await res.json(), ids);
          }
        } catch (e) {
          console.error(e);
          continue;
        }
        // Mode offline menjawab instan; beri jeda kecil supaya Arena tetap terasa hidup.
        if (result.source === 'mock') await new Promise((r) => setTimeout(r, Math.max(0, 450 - (Date.now() - started))));
        if (runId.current !== myRun) return;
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
    ids.forEach((id) => {
      reasons[id] = allResults.map((r) => r.reasons[id]).filter((x): x is string => Boolean(x));
    });
    if (STATIC) {
      if (runId.current === myRun) setSummary(mockSummary(s, versions));
      return;
    }
    try {
      const res = await fetch('/api/summary', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ stats: s, versions, reasons }),
      });
      if (runId.current === myRun) setSummary(await res.json());
    } catch {
      if (runId.current === myRun)
        setSummary({ headline: `Versi ${s.winner} paling laku`, reasons: reasons[s.winner]?.slice(0, 3) ?? [], suggestions: [], source: 'mock' });
    }
  }, [target, versions]);

  const selectedPersona = selected !== null ? personas.find((p) => p.id === selected) : undefined;

  return (
    <>
      <Header step={step} provider={provider} />
      {step === 'upload' && <UploadStep versions={versions} setVersions={setVersions} target={target} setTarget={setTarget} onStart={run} />}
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
          onMap={() => setStep('map')}
          onRestart={() => setStep('upload')}
          onRerun={() => {
            seed.current += 1;
            run();
          }}
        />
      )}
      {step === 'map' && stats && <MapView stats={stats} versions={versions} onBack={() => setStep('result')} />}
      {selectedPersona && (
        <PersonaModal
          persona={selectedPersona}
          assignment={assignments.get(selectedPersona.id)}
          result={results.find((r) => r.clusterId === selectedPersona.clusterId)}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}
