import { describe, it, expect } from 'vitest';
import { mkPatient } from './factory';
import { psaModule } from '@/lib/reversals/modules/psa';

describe('psaModule', () => {
  it('flags: male, age 70+, pending PSA screen', () => {
    const p = mkPatient({
      sex: 'male',
      age: 72,
      orders: { pendingPSAScreen: true },
    });
    const r = psaModule.applies(p);
    expect(r.flagged).toBe(true);
    expect(r.reason).toMatch(/70|USPSTF|Grade D/i);
  });

  it('does not flag: male, age 69, pending PSA screen (age < 70)', () => {
    const p = mkPatient({
      sex: 'male',
      age: 69,
      orders: { pendingPSAScreen: true },
    });
    const r = psaModule.applies(p);
    expect(r.flagged).toBe(false);
    expect(r.reason).toBe('');
  });

  it('does not flag: female, age 75, pending PSA screen', () => {
    const p = mkPatient({
      sex: 'female',
      age: 75,
      orders: { pendingPSAScreen: true },
    });
    const r = psaModule.applies(p);
    expect(r.flagged).toBe(false);
  });

  it('does not flag: male, age 75, no pending PSA screen', () => {
    const p = mkPatient({ sex: 'male', age: 75 });
    const r = psaModule.applies(p);
    expect(r.flagged).toBe(false);
  });
});
