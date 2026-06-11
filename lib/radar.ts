/**
 * lib/radar.ts
 *
 * Radar discovery agent: for a given reversal module id, builds a CandidateModule
 * by either reading a committed cache file (offline/demo) or calling Foundry IQ
 * (live mode) to compare superseded vs current guideline documents.
 *
 * Server-only: uses fs/promises, process.env secrets never leave the server.
 */

import { promises as fs } from 'fs';
import * as path from 'path';
import { registry } from '@/lib/reversals/registry';
import type { ReversalModule } from '@/lib/reversals/types';
import type { TraceStep } from '@/lib/types';
import { isMock, foundryRetrieve, mapActivityToTrace } from '@/lib/agent';

export interface CandidateModule {
  id: string;
  domain: string;
  title: string;
  oldRecommendation: string;
  currentRecommendation: string;
  pivotalTrial: { name: string; year: number; keyStat: string };
  supersededYear: number;
  currentYear: number;
  sources: string[];
  severity: 'critical' | 'high' | 'moderate';
  evidence: string;
  activity: TraceStep[];
  source: 'mock' | 'live' | 'fallback';
}

const DISCOVERED_DIR = path.join(process.cwd(), 'data', 'discovered');

function cachePath(id: string): string {
  return path.join(DISCOVERED_DIR, `${id}.json`);
}

function buildQuery(mod: ReversalModule): string {
  return (
    `Compare the superseded and current guideline documents for the ${mod.domain} domain ` +
    `regarding: ${mod.title}. ` +
    `Return ONLY a JSON object with keys: ` +
    `oldRecommendation, currentRecommendation, pivotalTrialName, pivotalTrialYear, ` +
    `pivotalTrialKeyStat, supersededYear, currentYear. ` +
    `Base it strictly on the retrieved guideline documents for the ${mod.domain} domain.`
  );
}

function extractJson(text: string): Record<string, unknown> | null {
  // Strip ```json fences if present
  const fenced = text.match(/```json\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;

  // Find the first balanced { ... } block
  const start = candidate.indexOf('{');
  if (start === -1) return null;

  let depth = 0;
  let end = -1;
  for (let i = start; i < candidate.length; i++) {
    if (candidate[i] === '{') depth++;
    else if (candidate[i] === '}') {
      depth--;
      if (depth === 0) { end = i; break; }
    }
  }
  if (end === -1) return null;

  try {
    return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function buildMockEvidence(mod: ReversalModule): string {
  return (
    `Mock discovery: comparing the superseded and current ${mod.domain} guidance, ` +
    `the ${mod.pivotalTrial.name} trial (${mod.pivotalTrial.year}) reversed ` +
    `"${mod.oldRecommendation.slice(0, 80)}..." in favour of "${mod.currentRecommendation.slice(0, 80)}...".`
  );
}

function buildMockActivity(mod: ReversalModule): TraceStep[] {
  return [
    { label: 'Searching guidelines', detail: `Querying superseded ${mod.domain} document.` },
    { label: 'Synthesizing grounded answer', detail: `Comparing superseded vs current ${mod.domain} guidance.` },
  ];
}

function buildDeterministicCandidate(
  mod: ReversalModule,
  source: 'mock' | 'fallback',
): CandidateModule {
  return {
    id: mod.id,
    domain: mod.domain,
    title: mod.title,
    oldRecommendation: mod.oldRecommendation,
    currentRecommendation: mod.currentRecommendation,
    pivotalTrial: { ...mod.pivotalTrial },
    supersededYear: mod.supersededYear,
    currentYear: mod.currentYear,
    sources: [...mod.sources],
    severity: mod.severity,
    evidence: buildMockEvidence(mod),
    activity: buildMockActivity(mod),
    source,
  };
}

export async function discover(
  id: string,
  opts?: { force?: boolean },
): Promise<CandidateModule> {
  const mod = registry.find((m) => m.id === id);
  if (!mod) {
    throw new Error(
      `Unknown reversal id: "${id}". Valid ids: ${registry.map((m) => m.id).join(', ')}.`,
    );
  }

  const file = cachePath(id);
  const force = opts?.force ?? false;

  // Return cache if it exists and force is not set
  if (!force) {
    try {
      const raw = await fs.readFile(file, 'utf-8');
      return JSON.parse(raw) as CandidateModule;
    } catch {
      // Cache miss: fall through to discovery
    }
  }

  let candidate: CandidateModule;

  if (isMock()) {
    candidate = buildDeterministicCandidate(mod, 'mock');

    // Only write cache in mock mode when force is explicitly set
    if (force) {
      await fs.mkdir(DISCOVERED_DIR, { recursive: true });
      await fs.writeFile(file, JSON.stringify(candidate, null, 2), 'utf-8');
    }
  } else {
    // Live mode: call Foundry IQ and parse the synthesized answer.
    // On retrieval failure, degrade to the deterministic candidate rather than throwing.
    let liveResult: { answerText: string; activity: unknown[]; references: unknown[] } | null = null;
    try {
      liveResult = await foundryRetrieve(buildQuery(mod));
    } catch {
      // Foundry IQ unavailable: fall back to deterministic data, do not write cache.
      return buildDeterministicCandidate(mod, 'fallback');
    }

    const parsed = extractJson(liveResult.answerText);

    const str = (key: string, fallback: string): string => {
      const v = parsed?.[key];
      return typeof v === 'string' && v.trim() ? v.trim() : fallback;
    };
    const num = (key: string, fallback: number): number => {
      const v = parsed?.[key];
      if (typeof v === 'number') return v;
      const n = parseInt(String(v), 10);
      return isNaN(n) ? fallback : n;
    };

    candidate = {
      id: mod.id,
      domain: mod.domain,
      title: mod.title,
      oldRecommendation: str('oldRecommendation', mod.oldRecommendation),
      currentRecommendation: str('currentRecommendation', mod.currentRecommendation),
      pivotalTrial: {
        name: str('pivotalTrialName', mod.pivotalTrial.name),
        year: num('pivotalTrialYear', mod.pivotalTrial.year),
        keyStat: str('pivotalTrialKeyStat', mod.pivotalTrial.keyStat),
      },
      supersededYear: num('supersededYear', mod.supersededYear),
      currentYear: num('currentYear', mod.currentYear),
      sources: [...mod.sources],
      severity: mod.severity,
      evidence: liveResult.answerText,
      activity: mapActivityToTrace(liveResult.activity),
      source: 'live',
    };

    // Only write cache on a genuine live success
    await fs.mkdir(DISCOVERED_DIR, { recursive: true });
    await fs.writeFile(file, JSON.stringify(candidate, null, 2), 'utf-8');
  }

  return candidate;
}
