/**
 * tests/cost-guard.test.ts
 *
 * Cost-guard: proves deterministic paths make ZERO network/LLM calls.
 *
 * Case A: assessCohort (pure engine) -- fetch must never fire.
 * Case B: GET /api/cohort route -- fetch must never fire.
 * Case C: POST /api/explain in MOCK mode -- fetch must never fire.
 *
 * If any of these assertions fail, a paid network call has leaked into a
 * path that must cost $0. Fix the source, not the test.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { assessCohort } from '@/lib/reversals/engine';
import { GET as cohortGET } from '@/app/api/cohort/route';
import { POST as explainPOST } from '@/app/api/explain/route';
import { patients } from '@/data/cohort';
import { registry } from '@/lib/reversals/registry';

// ---------------------------------------------------------------------------
// Helper: find the first flagged (patientId, moduleId) pair from the cohort.
// Done programmatically so the test stays robust if cohort data changes.
// ---------------------------------------------------------------------------
function findFlaggedPair(): { patientId: string; moduleId: string } {
  const results = assessCohort(patients, registry);
  for (const r of results) {
    if (r.flags.length > 0) {
      return { patientId: r.patient.id, moduleId: r.flags[0].moduleId };
    }
  }
  throw new Error('No flagged patient found in cohort: cost-guard test setup failure');
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------
describe('cost-guard: zero network calls on deterministic paths', () => {
  let fetchSpy: ReturnType<typeof vi.spyOn>;
  let savedMock: string | undefined;

  beforeEach(() => {
    // Spy on the global fetch. If it is ever called, not.toHaveBeenCalled() fails.
    fetchSpy = vi.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    vi.restoreAllMocks();
    // Restore MOCK env var if this test modified it.
    if (savedMock === undefined) {
      delete process.env.MOCK;
    } else {
      process.env.MOCK = savedMock;
    }
    savedMock = undefined;
  });

  // -------------------------------------------------------------------------
  // Case A: pure engine call
  // -------------------------------------------------------------------------
  it('Case A: assessCohort makes zero fetch calls', () => {
    const results = assessCohort(patients, registry);

    // Sanity: the engine must actually return patients so the assertion is non-vacuous.
    expect(results.length).toBeGreaterThan(0);

    // Guard: no network call was made.
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Case B: cohort route
  // -------------------------------------------------------------------------
  it('Case B: GET /api/cohort makes zero fetch calls', async () => {
    const res = await cohortGET();

    expect(res.ok).toBe(true);
    expect(res.status).toBe(200);

    const json = await res.json();
    // Sanity: valid summary with at least one patient.
    expect(typeof json.totalPatients).toBe('number');
    expect(json.totalPatients).toBeGreaterThan(0);

    // Guard: no network call was made.
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  // -------------------------------------------------------------------------
  // Case C: explain route in MOCK mode
  // -------------------------------------------------------------------------
  it('Case C: POST /api/explain in MOCK mode makes zero fetch calls', async () => {
    // Ensure MOCK mode is active for this test, saving the prior value.
    savedMock = process.env.MOCK;
    process.env.MOCK = 'true';

    const { patientId, moduleId } = findFlaggedPair();

    const req = new Request('http://x/api/explain', {
      method: 'POST',
      body: JSON.stringify({ patientId, moduleId }),
    });

    const res = await explainPOST(req);

    expect(res.status).toBe(200);

    const json = await res.json();
    // Sanity: mock response has expected shape.
    expect(json.source).toBe('mock');
    expect(typeof json.rationale).toBe('string');
    expect(json.rationale.length).toBeGreaterThan(0);

    // Guard: no network call was made.
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
