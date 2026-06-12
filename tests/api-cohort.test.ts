/**
 * tests/api-cohort.test.ts
 *
 * Contract test for GET /api/cohort in MOCK mode.
 * Zero network calls. Pure deterministic.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { GET as cohortGET } from '@/app/api/cohort/route';
import { patients } from '@/data/cohort';

describe('GET /api/cohort', () => {
  beforeEach(() => {
    process.env.MOCK = 'true';
  });

  it('returns 200 with expected summary shape', async () => {
    const res = await cohortGET();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(typeof json.totalPatients).toBe('number');
    expect(typeof json.flaggedPatients).toBe('number');
    expect(typeof json.totalFlags).toBe('number');
    expect(typeof json.domainsAffected).toBe('number');
    expect(json.severityCounts).toBeDefined();
    expect(typeof json.severityCounts.critical).toBe('number');
    expect(typeof json.severityCounts.high).toBe('number');
    expect(typeof json.severityCounts.moderate).toBe('number');
    expect(Array.isArray(json.rows)).toBe(true);
  });

  it('totalPatients equals full cohort size', async () => {
    const res = await cohortGET();
    const json = await res.json();
    expect(json.totalPatients).toBe(patients.length);
  });

  it('flaggedPatients is between 15 and 30', async () => {
    const res = await cohortGET();
    const json = await res.json();
    expect(json.flaggedPatients).toBeGreaterThanOrEqual(15);
    expect(json.flaggedPatients).toBeLessThanOrEqual(30);
  });

  it('every flagged row has flagCount >= 1; every clear row has flagCount 0', async () => {
    const res = await cohortGET();
    const json = await res.json();
    for (const row of json.rows) {
      if (row.status === 'flagged') {
        expect(row.flagCount).toBeGreaterThanOrEqual(1);
      } else {
        expect(row.flagCount).toBe(0);
      }
    }
  });

  it('severityCounts sums to totalFlags', async () => {
    const res = await cohortGET();
    const json = await res.json();
    const { critical, high, moderate } = json.severityCounts;
    expect(critical + high + moderate).toBe(json.totalFlags);
  });

  it('flagged rows are sorted criticals first', async () => {
    const res = await cohortGET();
    const json = await res.json();
    const RANK: Record<string, number> = { critical: 0, high: 1, moderate: 2 };
    const flaggedRows = json.rows.filter((r: { status: string }) => r.status === 'flagged');
    for (let i = 1; i < flaggedRows.length; i++) {
      const prev = RANK[flaggedRows[i - 1].topSeverity];
      const curr = RANK[flaggedRows[i].topSeverity];
      // Current severity rank must be >= previous (criticals come first)
      expect(curr).toBeGreaterThanOrEqual(prev);
    }
  });

  it('rows count equals totalPatients (all patients included)', async () => {
    const res = await cohortGET();
    const json = await res.json();
    expect(json.rows.length).toBe(json.totalPatients);
  });
});
