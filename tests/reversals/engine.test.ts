import { describe, it, expect } from 'vitest';
import { assessPatient, assessCohort } from '@/lib/reversals/engine';
import { registry } from '@/lib/reversals/registry';
import { mkPatient } from './factory';

describe('assessPatient', () => {
  it('returns empty array when no modules fire', () => {
    const p = mkPatient({ age: 40 });
    const flags = assessPatient(p, registry);
    expect(flags).toEqual([]);
  });

  it('returns a flag with full metadata for aspirin', () => {
    const p = mkPatient({ age: 65, medications: { aspirin: true } });
    const flags = assessPatient(p, registry);
    const f = flags.find((fl) => fl.moduleId === 'aspirin');
    expect(f).toBeDefined();
    expect(f!.domain).toBe('Cardiology');
    expect(f!.severity).toBe('high');
    expect(f!.pivotalTrial.name).toBe('ASPREE');
    expect(f!.pivotalTrial.year).toBe(2018);
    expect(f!.supersededYear).toBe(2016);
    expect(f!.currentYear).toBe(2022);
    expect(f!.oldRecommendation).toBeTruthy();
    expect(f!.currentRecommendation).toBeTruthy();
    expect(f!.sources.length).toBeGreaterThan(0);
    expect(f!.reason).toContain('60');
  });

  it('returns 2 flags for a patient tripping aspirin + hrt', () => {
    const p = mkPatient({
      age: 65,
      medications: { aspirin: true, systemicHRT: true },
      conditions: { menopausal: true, vasomotorSymptoms: false },
    });
    const flags = assessPatient(p, registry);
    const ids = flags.map((f) => f.moduleId);
    expect(ids).toContain('aspirin');
    expect(ids).toContain('hrt');
    expect(flags.length).toBe(2);
  });

  it('does not include non-matching modules in output', () => {
    const p = mkPatient({ age: 65, medications: { aspirin: true } });
    const flags = assessPatient(p, registry);
    expect(flags.every((f) => f.moduleId !== 'hrt')).toBe(true);
  });
});

describe('assessCohort', () => {
  it('returns one result per patient', () => {
    const patients = [
      mkPatient({ id: 'p1', age: 65, medications: { aspirin: true } }),
      mkPatient({ id: 'p2', age: 40 }),
    ];
    const results = assessCohort(patients, registry);
    expect(results.length).toBe(2);
    expect(results[0].patient.id).toBe('p1');
    expect(results[1].patient.id).toBe('p2');
  });

  it('correctly identifies flagged vs unflagged patients', () => {
    const patients = [
      mkPatient({ id: 'flagged', age: 65, medications: { aspirin: true } }),
      mkPatient({ id: 'clean', age: 40 }),
    ];
    const results = assessCohort(patients, registry);
    expect(results.find((r) => r.patient.id === 'flagged')!.flags.length).toBeGreaterThan(0);
    expect(results.find((r) => r.patient.id === 'clean')!.flags.length).toBe(0);
  });
});
