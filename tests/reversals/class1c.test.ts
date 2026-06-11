import { describe, it, expect } from 'vitest';
import { mkPatient } from './factory';
import { class1cModule } from '@/lib/reversals/modules/class1c';

describe('class1cModule', () => {
  it('flags: on class1C, has prior MI', () => {
    const p = mkPatient({
      conditions: { priorMI: true },
      medications: { class1C: true },
    });
    const r = class1cModule.applies(p);
    expect(r.flagged).toBe(true);
    expect(r.reason).toMatch(/CAST|contraindicated/i);
  });

  it('flags: on class1C, stableCAD', () => {
    const p = mkPatient({
      conditions: { stableCAD: true },
      medications: { class1C: true },
    });
    const r = class1cModule.applies(p);
    expect(r.flagged).toBe(true);
  });

  it('flags: on class1C, LVEF < 40', () => {
    const p = mkPatient({
      medications: { class1C: true },
      observations: { lvef: 35 },
    });
    const r = class1cModule.applies(p);
    expect(r.flagged).toBe(true);
  });

  it('does not flag: on class1C, no MI/CAD/low-LVEF', () => {
    const p = mkPatient({ medications: { class1C: true } });
    const r = class1cModule.applies(p);
    expect(r.flagged).toBe(false);
    expect(r.reason).toBe('');
  });

  it('does not flag: prior MI but not on class1C', () => {
    const p = mkPatient({ conditions: { priorMI: true } });
    const r = class1cModule.applies(p);
    expect(r.flagged).toBe(false);
  });

  it('does not flag: LVEF exactly 40 (not < 40)', () => {
    const p = mkPatient({
      medications: { class1C: true },
      observations: { lvef: 40 },
    });
    const r = class1cModule.applies(p);
    expect(r.flagged).toBe(false);
  });
});
