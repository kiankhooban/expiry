import { describe, it, expect } from 'vitest';
import { mkPatient } from './factory';
import { perioBetaModule } from '@/lib/reversals/modules/perioBeta';

describe('perioBetaModule', () => {
  it('flags: scheduled noncardiac surgery, beta-blocker naive, not on chronic beta-blocker', () => {
    const p = mkPatient({
      orders: { scheduledNoncardiacSurgery: true, betaBlockerNaive: true },
      medications: { betaBlockerChronic: false },
    });
    const r = perioBetaModule.applies(p);
    expect(r.flagged).toBe(true);
    expect(r.reason).toMatch(/POISE|2008|stroke/i);
  });

  it('does not flag: scheduled surgery, naive, but already on chronic beta-blocker', () => {
    const p = mkPatient({
      orders: { scheduledNoncardiacSurgery: true, betaBlockerNaive: true },
      medications: { betaBlockerChronic: true },
    });
    const r = perioBetaModule.applies(p);
    expect(r.flagged).toBe(false);
    expect(r.reason).toBe('');
  });

  it('does not flag: surgery scheduled, not naive', () => {
    const p = mkPatient({
      orders: { scheduledNoncardiacSurgery: true, betaBlockerNaive: false },
    });
    const r = perioBetaModule.applies(p);
    expect(r.flagged).toBe(false);
  });

  it('does not flag: naive but no surgery scheduled', () => {
    const p = mkPatient({
      orders: { betaBlockerNaive: true },
    });
    const r = perioBetaModule.applies(p);
    expect(r.flagged).toBe(false);
  });
});
