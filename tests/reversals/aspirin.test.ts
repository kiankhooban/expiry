import { describe, it, expect } from 'vitest';
import { mkPatient } from './factory';
import { aspirinModule } from '@/lib/reversals/modules/aspirin';

describe('aspirinModule', () => {
  it('flags: age 60+, no secondary prevention, on aspirin', () => {
    const p = mkPatient({ age: 65, medications: { aspirin: true } });
    const r = aspirinModule.applies(p);
    expect(r.flagged).toBe(true);
    expect(r.reason).toMatch(/60/);
  });

  it('does not flag: age 60+, on aspirin, but has prior MI (secondary prevention)', () => {
    const p = mkPatient({ age: 65, conditions: { priorMI: true }, medications: { aspirin: true } });
    const r = aspirinModule.applies(p);
    expect(r.flagged).toBe(false);
    expect(r.reason).toBe('');
  });

  it('does not flag: age 59, on aspirin, no secondary prevention', () => {
    const p = mkPatient({ age: 59, medications: { aspirin: true } });
    const r = aspirinModule.applies(p);
    expect(r.flagged).toBe(false);
  });

  it('does not flag: age 65, not on aspirin', () => {
    const p = mkPatient({ age: 65 });
    const r = aspirinModule.applies(p);
    expect(r.flagged).toBe(false);
  });
});
