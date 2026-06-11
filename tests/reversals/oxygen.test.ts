import { describe, it, expect } from 'vitest';
import { mkPatient } from './factory';
import { oxygenModule } from '@/lib/reversals/modules/oxygen';

describe('oxygenModule', () => {
  it('flags: oxygen order in MI, O2 sat >= 90', () => {
    const p = mkPatient({
      orders: { oxygenOrderInMI: true },
      observations: { o2sat: 95 },
    });
    const r = oxygenModule.applies(p);
    expect(r.flagged).toBe(true);
    expect(r.reason).toMatch(/DETO2X|normoxem|2017/i);
  });

  it('flags: oxygen order, O2 sat exactly 90', () => {
    const p = mkPatient({
      orders: { oxygenOrderInMI: true },
      observations: { o2sat: 90 },
    });
    const r = oxygenModule.applies(p);
    expect(r.flagged).toBe(true);
  });

  it('does not flag: oxygen order, O2 sat < 90 (hypoxemic)', () => {
    const p = mkPatient({
      orders: { oxygenOrderInMI: true },
      observations: { o2sat: 88 },
    });
    const r = oxygenModule.applies(p);
    expect(r.flagged).toBe(false);
    expect(r.reason).toBe('');
  });

  it('does not flag: no oxygen order, O2 sat 98', () => {
    const p = mkPatient({ observations: { o2sat: 98 } });
    const r = oxygenModule.applies(p);
    expect(r.flagged).toBe(false);
  });

  it('does not flag: oxygen order, O2 sat null', () => {
    const p = mkPatient({
      orders: { oxygenOrderInMI: true },
      observations: { o2sat: null },
    });
    const r = oxygenModule.applies(p);
    expect(r.flagged).toBe(false);
  });
});
