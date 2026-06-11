import { describe, it, expect } from 'vitest';
import { mkPatient } from './factory';
import { pciModule } from '@/lib/reversals/modules/pci';

describe('pciModule', () => {
  it('flags: stableCAD with elective PCI referral', () => {
    const p = mkPatient({
      conditions: { stableCAD: true },
      orders: { electivePCIReferralStableCAD: true },
    });
    const r = pciModule.applies(p);
    expect(r.flagged).toBe(true);
    expect(r.reason).toMatch(/COURAGE|OMT|2007/i);
  });

  it('does not flag: stableCAD, no PCI referral', () => {
    const p = mkPatient({ conditions: { stableCAD: true } });
    const r = pciModule.applies(p);
    expect(r.flagged).toBe(false);
    expect(r.reason).toBe('');
  });

  it('does not flag: elective PCI referral but no stableCAD', () => {
    const p = mkPatient({ orders: { electivePCIReferralStableCAD: true } });
    const r = pciModule.applies(p);
    expect(r.flagged).toBe(false);
  });
});
