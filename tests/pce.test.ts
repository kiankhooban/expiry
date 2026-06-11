import { describe, it, expect } from 'vitest';
import { tenYearASCVDRisk } from '@/lib/pce';
import type { Patient } from '@/lib/types';

const base: Patient = {
  id: 'x', name: 'x', age: 55, sex: 'male', race: 'white',
  systolicBP: 120, treatedHypertension: false, totalCholesterol: 213, hdl: 50,
  smoker: false, diabetes: false,
  history: { priorASCVD: false, giUlcer: false, anticoagulantOrNsaid: false, thrombocytopenia: false },
  onAspirin: false,
};

describe('tenYearASCVDRisk', () => {
  it('non-smoking white male age 55, TC213, HDL50, SBP120 untreated -> ~5.3% (within 4-7%)', () => {
    const r = tenYearASCVDRisk(base);
    expect(r).toBeGreaterThan(4); expect(r).toBeLessThan(7);
  });
  it('African-American female reference rises plausibly', () => {
    const r = tenYearASCVDRisk({ ...base, sex: 'female', race: 'african_american', age: 55, systolicBP: 130, totalCholesterol: 213, hdl: 50, smoker: true, diabetes: true, treatedHypertension: true });
    expect(r).toBeGreaterThan(10); expect(r).toBeLessThanOrEqual(100);
  });
  it('smoking strictly increases risk vs identical non-smoker', () => {
    expect(tenYearASCVDRisk({ ...base, smoker: true })).toBeGreaterThan(tenYearASCVDRisk(base));
  });
  it('treated hypertension at higher SBP increases risk', () => {
    expect(tenYearASCVDRisk({ ...base, systolicBP: 160, treatedHypertension: true })).toBeGreaterThan(tenYearASCVDRisk(base));
  });
  it('always returns a bounded percentage', () => {
    const r = tenYearASCVDRisk({ ...base, age: 75, systolicBP: 180, smoker: true, diabetes: true, totalCholesterol: 280, hdl: 30 });
    expect(r).toBeGreaterThanOrEqual(0); expect(r).toBeLessThanOrEqual(100);
  });
});
