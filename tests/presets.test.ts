import { describe, it, expect } from 'vitest';
import { blankPatient, PRESETS } from '@/data/presets';
import { assessPatient } from '@/lib/reversals/engine';
import { registry } from '@/lib/reversals/registry';

describe('blankPatient', () => {
  it('produces a patient that flags nothing', () => {
    expect(assessPatient(blankPatient(), registry)).toEqual([]);
  });
});

describe('PRESETS', () => {
  it('every preset builds a usable patient', () => {
    expect(PRESETS.length).toBeGreaterThanOrEqual(3);
    for (const preset of PRESETS) {
      const p = preset.build();
      expect(typeof p.age).toBe('number');
      expect(p.conditions).toBeDefined();
      expect(p.medications).toBeDefined();
      // assessPatient must not throw on any preset.
      expect(() => assessPatient(p, registry)).not.toThrow();
    }
  });
});
