/**
 * tests/api-explain.test.ts
 *
 * Contract test for POST /api/explain in MOCK mode.
 * Zero network calls.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { POST as explainPOST } from '@/app/api/explain/route';
import { patients } from '@/data/cohort';
import { registry } from '@/lib/reversals/registry';
import { assessCohort } from '@/lib/reversals/engine';

function req(body: unknown) {
  return new Request('http://x/api/explain', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// Find the first patient that is actually flagged, and which module flagged them.
function findFlaggedPair(): { patientId: string; moduleId: string } {
  const results = assessCohort(patients, registry);
  for (const r of results) {
    if (r.flags.length > 0) {
      return { patientId: r.patient.id, moduleId: r.flags[0].moduleId };
    }
  }
  throw new Error('No flagged patient found in cohort: test setup failure');
}

// Find a patient NOT flagged by a specific module.
function findUnflaggedPair(moduleId: string): string {
  const results = assessCohort(patients, registry);
  for (const r of results) {
    const hasMod = r.flags.some((f) => f.moduleId === moduleId);
    if (!hasMod) return r.patient.id;
  }
  throw new Error(`All patients flagged by ${moduleId}: test setup failure`);
}

describe('POST /api/explain', () => {
  beforeEach(() => {
    process.env.MOCK = 'true';
  });

  it('400 on invalid json body', async () => {
    const badReq = new Request('http://x/api/explain', {
      method: 'POST',
      body: 'not-json',
    });
    const res = await explainPOST(badReq);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe('invalid json');
  });

  it('400 on missing patientId', async () => {
    const res = await explainPOST(req({ moduleId: 'aspirin' }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/patientId/i);
  });

  it('400 on missing moduleId', async () => {
    const { patientId } = findFlaggedPair();
    const res = await explainPOST(req({ patientId }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/moduleId/i);
  });

  it('400 on unknown patientId', async () => {
    const res = await explainPOST(req({ patientId: 'does-not-exist', moduleId: 'aspirin' }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/unknown patient/i);
  });

  it('400 on unknown moduleId', async () => {
    const { patientId } = findFlaggedPair();
    const res = await explainPOST(req({ patientId, moduleId: 'not-a-real-module' }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/unknown reversal/i);
  });

  it('400 when patient is not flagged by the module', async () => {
    const { moduleId } = findFlaggedPair();
    const unflaggedId = findUnflaggedPair(moduleId);
    const res = await explainPOST(req({ patientId: unflaggedId, moduleId }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe('patient is not flagged by this reversal');
  });

  it('200 with non-empty rationale, activity array, and source=mock for a known flagged pair', async () => {
    const { patientId, moduleId } = findFlaggedPair();
    const res = await explainPOST(req({ patientId, moduleId }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(typeof json.rationale).toBe('string');
    expect(json.rationale.length).toBeGreaterThan(0);
    expect(Array.isArray(json.activity)).toBe(true);
    expect(json.activity.length).toBeGreaterThan(0);
    expect(json.source).toBe('mock');
    expect(Array.isArray(json.sources)).toBe(true);
  });

  it('200 rationale mentions the patient name', async () => {
    const { patientId, moduleId } = findFlaggedPair();
    const patient = patients.find((p) => p.id === patientId)!;
    const res = await explainPOST(req({ patientId, moduleId }));
    const json = await res.json();
    expect(json.rationale).toContain(patient.name);
  });
});

describe('/api/explain custom patient path', () => {
  beforeEach(() => {
    process.env.MOCK = 'true';
  });

  it('returns a mock rationale for a flagged custom patient', async () => {
    const aspPatient = patients.find((p) => p.id === 'asp-003')!;
    const res = await explainPOST(req({ patient: aspPatient, moduleId: 'aspirin' }));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(typeof data.rationale).toBe('string');
    expect(data.source).toBe('mock');
  });

  it('rejects a custom patient that is not flagged by the module', async () => {
    const clean = patients.find((p) => p.id === 'clean-001')!;
    const res = await explainPOST(req({ patient: clean, moduleId: 'aspirin' }));
    expect(res.status).toBe(400);
  });

  it('rejects a malformed custom patient', async () => {
    const res = await explainPOST(req({ patient: { not: 'a patient' }, moduleId: 'aspirin' }));
    expect(res.status).toBe(400);
  });

  it('still rejects an unknown cohort patientId (existing path intact)', async () => {
    const res = await explainPOST(req({ patientId: 'does-not-exist', moduleId: 'aspirin' }));
    expect(res.status).toBe(400);
  });
});
