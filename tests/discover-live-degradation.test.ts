/**
 * tests/discover-live-degradation.test.ts
 *
 * Task E3 TDD: graceful degradation for discover() in live mode.
 *
 * radar.ts uses `import { promises as fs } from 'fs'` (named export).
 * We mock the `promises` named export from the `fs` module.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { registry } from '@/lib/reversals/registry';

// ---------------------------------------------------------------------------
// Mock `fs` named export `promises`.
// radar.ts does: import { promises as fs } from 'fs'
// so the mock must expose a `promises` property.
// ---------------------------------------------------------------------------
vi.mock('fs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('fs')>();
  return {
    ...actual,
    promises: {
      readFile: vi.fn().mockRejectedValue(new Error('no cache')),
      mkdir: vi.fn().mockResolvedValue(undefined),
      writeFile: vi.fn().mockResolvedValue(undefined),
    },
  };
});

vi.mock('@/lib/agent', () => ({
  isMock: () => false,
  foundryRetrieve: vi.fn(),
  mapActivityToTrace: vi.fn((a: unknown[]) => a),
}));

// Import after mocks are established
import { promises as fsMock } from 'fs';
import { foundryRetrieve } from '@/lib/agent';
import { discover } from '@/lib/radar';

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('discover() (live mode)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Re-establish default mock behaviour cleared by clearAllMocks
    vi.mocked(fsMock.readFile).mockRejectedValue(new Error('no cache'));
    vi.mocked(fsMock.mkdir).mockResolvedValue(undefined);
    vi.mocked(fsMock.writeFile).mockResolvedValue(undefined);
  });

  it('4. foundryRetrieve failure falls back to deterministic candidate, source=fallback, no cache write', async () => {
    vi.mocked(foundryRetrieve).mockRejectedValue(new Error('Foundry IQ down'));

    const mod = registry[0];

    // force:true bypasses the cache read and goes straight to live/fallback branch
    const candidate = await discover(mod.id, { force: true });

    expect(candidate.source).toBe('fallback');
    expect(candidate.id).toBe(mod.id);
    expect(candidate.title).toBe(mod.title);
    expect(candidate.domain).toBe(mod.domain);
    expect(candidate.currentRecommendation).toBe(mod.currentRecommendation);
    expect(candidate.oldRecommendation).toBe(mod.oldRecommendation);
    expect(candidate.pivotalTrial.name).toBe(mod.pivotalTrial.name);
    expect(candidate.pivotalTrial.year).toBe(mod.pivotalTrial.year);
    expect(candidate.severity).toBe(mod.severity);

    // No cache file must have been written for a fallback candidate
    expect(vi.mocked(fsMock.writeFile)).not.toHaveBeenCalled();
  });

  it('5. unknown id still throws regardless of Foundry state', async () => {
    vi.mocked(foundryRetrieve).mockRejectedValue(new Error('should not reach'));

    await expect(discover('not-a-real-id')).rejects.toThrow(/unknown reversal id/i);
  });
});
