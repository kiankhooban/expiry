/**
 * tests/api-discover.test.ts
 *
 * Contract test for POST /api/discover in MOCK mode.
 * Never calls Azure. Reads committed cache files.
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { POST as discoverPOST } from '@/app/api/discover/route';

function req(body: unknown) {
  return new Request('http://x/api/discover', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

describe('POST /api/discover', () => {
  beforeEach(() => {
    process.env.MOCK = 'true';
  });

  it('returns a candidate with correct id and pivotalTrial for class1c', async () => {
    const res = await discoverPOST(req({ domain: 'class1c' }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.candidate).toBeDefined();
    expect(json.candidate.id).toBe('class1c');
    expect(json.candidate.pivotalTrial).toBeDefined();
    expect(typeof json.candidate.pivotalTrial.name).toBe('string');
    expect(json.candidate.pivotalTrial.name.length).toBeGreaterThan(0);
  });

  it('returns a candidate with correct severity and years', async () => {
    const res = await discoverPOST(req({ domain: 'class1c' }));
    const json = await res.json();
    expect(json.candidate.severity).toBe('critical');
    expect(json.candidate.supersededYear).toBe(1989);
    expect(json.candidate.currentYear).toBe(1992);
  });

  it('400 on missing domain', async () => {
    const res = await discoverPOST(req({}));
    expect(res.status).toBe(400);
  });

  it('400 on unknown domain', async () => {
    const res = await discoverPOST(req({ domain: 'not-a-real-domain' }));
    expect(res.status).toBe(400);
  });

  it('400 on invalid json body', async () => {
    const badReq = new Request('http://x/api/discover', {
      method: 'POST',
      body: 'not-json',
    });
    const res = await discoverPOST(badReq);
    expect(res.status).toBe(400);
  });
});
