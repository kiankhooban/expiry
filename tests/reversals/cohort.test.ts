import { describe, it, expect } from 'vitest';
import { patients } from '@/data/cohort';
import { registry } from '@/lib/reversals/registry';
import { assessCohort } from '@/lib/reversals/engine';

describe('cohort', () => {
  it('contains between 60 and 65 patients', () => {
    expect(patients.length).toBeGreaterThanOrEqual(60);
    expect(patients.length).toBeLessThanOrEqual(65);
  });

  it('all patient ids are unique', () => {
    const ids = patients.map((p) => p.id);
    const unique = new Set(ids);
    expect(unique.size).toBe(patients.length);
  });

  it('every registry module flags at least one patient', () => {
    const results = assessCohort(patients, registry);
    const flaggedModuleIds = new Set(
      results.flatMap((r) => r.flags.map((f) => f.moduleId)),
    );
    const registryIds = new Set(registry.map((m) => m.id));
    for (const id of registryIds) {
      expect(flaggedModuleIds.has(id), `module "${id}" must flag at least one patient`).toBe(true);
    }
  });

  it('total distinct flagged patients is between 15 and 30', () => {
    const results = assessCohort(patients, registry);
    const flaggedCount = results.filter((r) => r.flags.length > 0).length;
    expect(flaggedCount).toBeGreaterThanOrEqual(15);
    expect(flaggedCount).toBeLessThanOrEqual(30);
  });

  it('at least one patient has 2 or more flags', () => {
    const results = assessCohort(patients, registry);
    const multiFlag = results.some((r) => r.flags.length >= 2);
    expect(multiFlag).toBe(true);
  });

  it('every clean-* patient is unflagged (negative criteria hold)', () => {
    const results = assessCohort(patients, registry);
    const cleanWithFlags = results
      .filter((r) => r.patient.id.startsWith('clean-') && r.flags.length > 0)
      .map((r) => `${r.patient.id}: ${r.flags.map((f) => f.moduleId).join(', ')}`);
    expect(cleanWithFlags, `clean patients must not be flagged: ${cleanWithFlags.join('; ')}`).toEqual([]);
  });
});
