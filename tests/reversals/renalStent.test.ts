import { describe, it, expect } from 'vitest';
import { mkPatient } from './factory';
import { renalStentModule } from '@/lib/reversals/modules/renalStent';

describe('renalStentModule', () => {
  it('flags: renal artery stenosis + renal stent referral', () => {
    const p = mkPatient({
      conditions: { renalArteryStenosis: true },
      orders: { renalStentReferral: true },
    });
    const r = renalStentModule.applies(p);
    expect(r.flagged).toBe(true);
    expect(r.reason).toMatch(/CORAL|2014/i);
  });

  it('does not flag: renal artery stenosis, no stent referral', () => {
    const p = mkPatient({ conditions: { renalArteryStenosis: true } });
    const r = renalStentModule.applies(p);
    expect(r.flagged).toBe(false);
    expect(r.reason).toBe('');
  });

  it('does not flag: stent referral but no renal artery stenosis', () => {
    const p = mkPatient({ orders: { renalStentReferral: true } });
    const r = renalStentModule.applies(p);
    expect(r.flagged).toBe(false);
  });
});
