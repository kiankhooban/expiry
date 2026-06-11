/**
 * tests/radar-validation.test.ts
 *
 * 10/10 validation harness: reads committed data/discovered/<id>.json for each
 * registry module and asserts that key fields match the registry ground truth.
 *
 * Never calls Azure. Deterministic: reads committed cache only.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { registry } from '@/lib/reversals/registry';
import type { CandidateModule } from '@/lib/radar';

const DISCOVERED_DIR = join(process.cwd(), 'data', 'discovered');

function readCache(id: string): CandidateModule {
  const file = join(DISCOVERED_DIR, `${id}.json`);
  if (!existsSync(file)) {
    throw new Error(
      `Cache file missing for "${id}": run "MOCK=true npx tsx scripts/refresh_discovery.ts" to seed it.`,
    );
  }
  return JSON.parse(readFileSync(file, 'utf-8')) as CandidateModule;
}

function trialMatches(discovered: string, expected: string): boolean {
  const d = discovered.toLowerCase();
  const e = expected.toLowerCase();
  return d.includes(e) || e.includes(d);
}

describe('Radar validation harness (10/10 re-discovered)', () => {
  for (const mod of registry) {
    describe(`module: ${mod.id}`, () => {
      // Read cache outside of individual it() blocks so all assertions share one read
      const getCandidate = (): CandidateModule => readCache(mod.id);

      it('cache file exists and is valid JSON', () => {
        expect(() => getCandidate()).not.toThrow();
      });

      it('id matches registry', () => {
        expect(getCandidate().id).toBe(mod.id);
      });

      it('domain matches registry', () => {
        expect(getCandidate().domain).toBe(mod.domain);
      });

      it('severity matches registry', () => {
        expect(getCandidate().severity).toBe(mod.severity);
      });

      it('pivotalTrial.name matches registry (case-insensitive substring)', () => {
        expect(trialMatches(getCandidate().pivotalTrial.name, mod.pivotalTrial.name)).toBe(true);
      });

      it('supersededYear matches registry (exact)', () => {
        expect(getCandidate().supersededYear).toBe(mod.supersededYear);
      });

      it('currentYear matches registry (exact)', () => {
        expect(getCandidate().currentYear).toBe(mod.currentYear);
      });
    });
  }
});
