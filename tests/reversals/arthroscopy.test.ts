import { describe, it, expect } from 'vitest';
import { mkPatient } from './factory';
import { arthroscopyModule } from '@/lib/reversals/modules/arthroscopy';

describe('arthroscopyModule', () => {
  it('flags: kneeOA, degenerative meniscal tear, age > 50, KL grade >= 2', () => {
    const p = mkPatient({
      age: 55,
      conditions: { kneeOA: true, degenerativeMeniscalTear: true },
      observations: { kellgrenLawrenceGrade: 2 },
    });
    const r = arthroscopyModule.applies(p);
    expect(r.flagged).toBe(true);
    expect(r.reason).toMatch(/Moseley|2002|OA|osteoarthritis/i);
  });

  it('does not flag: kneeOA, meniscal tear, age 50 exactly (not > 50)', () => {
    const p = mkPatient({
      age: 50,
      conditions: { kneeOA: true, degenerativeMeniscalTear: true },
      observations: { kellgrenLawrenceGrade: 2 },
    });
    const r = arthroscopyModule.applies(p);
    expect(r.flagged).toBe(false);
    expect(r.reason).toBe('');
  });

  it('does not flag: kneeOA, age 55, KL grade 1 (< 2)', () => {
    const p = mkPatient({
      age: 55,
      conditions: { kneeOA: true, degenerativeMeniscalTear: true },
      observations: { kellgrenLawrenceGrade: 1 },
    });
    const r = arthroscopyModule.applies(p);
    expect(r.flagged).toBe(false);
  });

  it('does not flag: kneeOA, age 55, KL grade null', () => {
    const p = mkPatient({
      age: 55,
      conditions: { kneeOA: true, degenerativeMeniscalTear: true },
      observations: { kellgrenLawrenceGrade: null },
    });
    const r = arthroscopyModule.applies(p);
    expect(r.flagged).toBe(false);
  });

  it('does not flag: no kneeOA, all other criteria met', () => {
    const p = mkPatient({
      age: 55,
      conditions: { degenerativeMeniscalTear: true },
      observations: { kellgrenLawrenceGrade: 3 },
    });
    const r = arthroscopyModule.applies(p);
    expect(r.flagged).toBe(false);
  });
});
