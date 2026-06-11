import { describe, it, expect } from 'vitest';
import { mkPatient } from './factory';
import { hrtModule } from '@/lib/reversals/modules/hrt';

describe('hrtModule', () => {
  it('flags: menopausal, on systemic HRT, no vasomotor symptoms', () => {
    const p = mkPatient({
      conditions: { menopausal: true, vasomotorSymptoms: false },
      medications: { systemicHRT: true },
    });
    const r = hrtModule.applies(p);
    expect(r.flagged).toBe(true);
    expect(r.reason).toMatch(/WHI|chronic|prevention/i);
  });

  it('does not flag: menopausal, on HRT, but has vasomotor symptoms (legitimate use)', () => {
    const p = mkPatient({
      conditions: { menopausal: true, vasomotorSymptoms: true },
      medications: { systemicHRT: true },
    });
    const r = hrtModule.applies(p);
    expect(r.flagged).toBe(false);
    expect(r.reason).toBe('');
  });

  it('does not flag: menopausal, no HRT', () => {
    const p = mkPatient({ conditions: { menopausal: true } });
    const r = hrtModule.applies(p);
    expect(r.flagged).toBe(false);
  });
});
