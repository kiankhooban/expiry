/**
 * tests/explain-live-degradation.test.ts
 *
 * Task E3 TDD: graceful degradation for POST /api/explain in live mode.
 *
 * vi.mock is hoisted to module top; per-test behavior is set via mockImplementation.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { patients } from '@/data/cohort';
import { registry } from '@/lib/reversals/registry';
import { assessCohort } from '@/lib/reversals/engine';

// ---------------------------------------------------------------------------
// Top-level mocks: hoisted by Vitest before any imports are resolved.
// foundryRetrieve and mapActivityToTrace behavior is set per-test below.
// ---------------------------------------------------------------------------
vi.mock('@/lib/agent', () => ({
  isMock: () => false,
  foundryRetrieve: vi.fn(),
  mapActivityToTrace: vi.fn((activity: unknown[]) =>
    (activity as { label?: string }[]).map((s) => ({
      label: s?.label ?? 'Retrieval step',
      detail: 'Step detail.',
    }))
  ),
}));

// Import the mocked agent AFTER vi.mock so we get the mock instances.
import { foundryRetrieve, mapActivityToTrace } from '@/lib/agent';
import { POST as explainPOST } from '@/app/api/explain/route';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function req(body: unknown) {
  return new Request('http://x/api/explain', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

function findFlaggedPair(): { patientId: string; moduleId: string } {
  const results = assessCohort(patients, registry);
  for (const r of results) {
    if (r.flags.length > 0) {
      return { patientId: r.patient.id, moduleId: r.flags[0].moduleId };
    }
  }
  throw new Error('No flagged patient found in cohort: test setup failure');
}

function findUnflaggedPair(moduleId: string): string {
  const results = assessCohort(patients, registry);
  for (const r of results) {
    if (!r.flags.some((f) => f.moduleId === moduleId)) return r.patient.id;
  }
  throw new Error(`All patients flagged by ${moduleId}: test setup failure`);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('POST /api/explain (live mode)', () => {
  beforeEach(() => {
    // Ensure we are NOT in MOCK env mode for these tests.
    // The vi.mock above overrides isMock() to return false regardless.
    delete process.env.MOCK;
    vi.clearAllMocks();
  });

  it('1. foundryRetrieve failure degrades to 200 with source=fallback', async () => {
    (foundryRetrieve as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error('Foundry IQ down')
    );

    const { patientId, moduleId } = findFlaggedPair();
    const patient = patients.find((p) => p.id === patientId)!;
    const mod = registry.find((m) => m.id === moduleId)!;
    const assessment = mod.applies(patient);

    const res = await explainPOST(req({ patientId, moduleId }));
    expect(res.status).toBe(200);

    const json = await res.json() as {
      rationale: string;
      activity: { label: string; detail?: string }[];
      sources: string[];
      source: string;
    };

    expect(json.source).toBe('fallback');
    expect(typeof json.rationale).toBe('string');
    expect(json.rationale.length).toBeGreaterThan(0);
    // Rationale must embed the deterministic assessment reason
    expect(json.rationale).toContain(assessment.reason);
    // Sources come from module registry
    expect(Array.isArray(json.sources)).toBe(true);
    expect(json.sources.length).toBeGreaterThan(0);
    // Activity is a non-empty array
    expect(Array.isArray(json.activity)).toBe(true);
    expect(json.activity.length).toBeGreaterThan(0);
  });

  it('2. foundryRetrieve success still yields 200 with source=live', async () => {
    const fakeResult = {
      answerText: 'Grounded rationale from Foundry IQ.',
      activity: [{ label: 'Synthesizing grounded answer' }],
      references: [],
    };
    (foundryRetrieve as ReturnType<typeof vi.fn>).mockResolvedValue(fakeResult);
    (mapActivityToTrace as ReturnType<typeof vi.fn>).mockReturnValue([
      { label: 'Synthesizing grounded answer', detail: 'Completed in 42ms.' },
    ]);

    const { patientId, moduleId } = findFlaggedPair();
    const res = await explainPOST(req({ patientId, moduleId }));

    expect(res.status).toBe(200);
    const json = await res.json() as { source: string; rationale: string };
    expect(json.source).toBe('live');
    expect(json.rationale).toBe('Grounded rationale from Foundry IQ.');
  });

  it('3. validation regression: not-flagged patient still returns 400 even in live mode', async () => {
    // foundryRetrieve should never be called for a validation failure
    (foundryRetrieve as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error('should not be called')
    );

    const { moduleId } = findFlaggedPair();
    const unflaggedPatientId = findUnflaggedPair(moduleId);

    const res = await explainPOST(req({ patientId: unflaggedPatientId, moduleId }));
    expect(res.status).toBe(400);
    const json = await res.json() as { error: string };
    expect(json.error).toBe('patient is not flagged by this reversal');
  });
});
