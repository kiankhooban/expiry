import { describe, it, expect } from 'vitest';
import { mapActivityToTrace } from '@/lib/agent';

describe('mapActivityToTrace', () => {
  it('maps a known activity array to humanized step labels', () => {
    const activity = [
      { type: 'modelQueryPlanning' },
      { type: 'searchIndex' },
      { type: 'answerSynthesis' },
    ];
    const steps = mapActivityToTrace(activity);
    expect(steps).toHaveLength(3);
    expect(steps[0].label).toBe('Query planning');
    expect(steps[1].label).toBe('Searching guidelines');
    expect(steps[2].label).toBe('Synthesizing grounded answer');
    // All labels and details must be non-empty strings
    for (const step of steps) {
      expect(typeof step.label).toBe('string');
      expect(step.label.length).toBeGreaterThan(0);
      expect(typeof step.detail).toBe('string');
      expect(step.detail.length).toBeGreaterThan(0);
    }
  });

  it('returns exactly 1 generic step when activity is empty', () => {
    const steps = mapActivityToTrace([]);
    expect(steps).toHaveLength(1);
    expect(steps[0].label).toBe('Retrieval step');
    expect(steps[0].detail.length).toBeGreaterThan(0);
  });

  it('handles azureSearch type', () => {
    const steps = mapActivityToTrace([{ type: 'azureSearch' }]);
    expect(steps[0].label).toBe('Searching guidelines');
  });

  it('handles semanticReranker type', () => {
    const steps = mapActivityToTrace([{ type: 'semanticReranker' }]);
    expect(steps[0].label).toBe('Ranking relevance');
  });

  it('handles modelAnswerSynthesis type', () => {
    const steps = mapActivityToTrace([{ type: 'modelAnswerSynthesis' }]);
    expect(steps[0].label).toBe('Synthesizing grounded answer');
  });

  it('includes elapsed ms in detail when present', () => {
    const steps = mapActivityToTrace([{ type: 'searchIndex', elapsedMs: 123 }]);
    expect(steps[0].detail).toContain('123ms');
  });

  it('uses generic label for unknown type but keeps non-empty strings', () => {
    const steps = mapActivityToTrace([{ type: '' }]);
    expect(steps[0].label).toBe('Retrieval step');
    expect(steps[0].detail.length).toBeGreaterThan(0);
  });
});
