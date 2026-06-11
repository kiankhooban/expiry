import { describe, it, expect } from 'vitest';
import { mkPatient } from './factory';
import { glucoseModule } from '@/lib/reversals/modules/glucose';

describe('glucoseModule', () => {
  it('flags: T2DM, age 65+, on insulin/sulfonylurea, HbA1c < 7.0', () => {
    const p = mkPatient({
      age: 68,
      conditions: { type2Diabetes: true },
      medications: { insulinOrSulfonylurea: true },
      observations: { hba1c: 6.5 },
    });
    const r = glucoseModule.applies(p);
    expect(r.flagged).toBe(true);
    expect(r.reason).toMatch(/ACCORD|2008|HbA1c|hba1c/i);
  });

  it('does not flag: T2DM, age 65+, on insulin, but HbA1c is 7.0 (not < 7.0)', () => {
    const p = mkPatient({
      age: 68,
      conditions: { type2Diabetes: true },
      medications: { insulinOrSulfonylurea: true },
      observations: { hba1c: 7.0 },
    });
    const r = glucoseModule.applies(p);
    expect(r.flagged).toBe(false);
    expect(r.reason).toBe('');
  });

  it('does not flag: T2DM, age 64 (under 65), HbA1c 6.5', () => {
    const p = mkPatient({
      age: 64,
      conditions: { type2Diabetes: true },
      medications: { insulinOrSulfonylurea: true },
      observations: { hba1c: 6.5 },
    });
    const r = glucoseModule.applies(p);
    expect(r.flagged).toBe(false);
  });

  it('does not flag: T2DM, age 70, HbA1c null', () => {
    const p = mkPatient({
      age: 70,
      conditions: { type2Diabetes: true },
      medications: { insulinOrSulfonylurea: true },
      observations: { hba1c: null },
    });
    const r = glucoseModule.applies(p);
    expect(r.flagged).toBe(false);
  });
});
