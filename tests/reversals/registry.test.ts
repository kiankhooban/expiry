import { describe, it, expect } from 'vitest';
import { registry } from '@/lib/reversals/registry';

describe('registry', () => {
  it('contains exactly 10 modules', () => {
    expect(registry.length).toBe(10);
  });

  it('all module ids are unique', () => {
    const ids = registry.map((m) => m.id);
    expect(new Set(ids).size).toBe(10);
  });

  it('contains expected module ids', () => {
    const ids = registry.map((m) => m.id);
    expect(ids).toContain('aspirin');
    expect(ids).toContain('hrt');
    expect(ids).toContain('glucose');
    expect(ids).toContain('psa');
    expect(ids).toContain('class1c');
    expect(ids).toContain('pci');
    expect(ids).toContain('oxygen');
    expect(ids).toContain('perioBeta');
    expect(ids).toContain('arthroscopy');
    expect(ids).toContain('renalStent');
  });
});
