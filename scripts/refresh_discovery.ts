/**
 * scripts/refresh_discovery.ts
 *
 * Discovers (or re-discovers) all 10 reversal modules, writes each result to
 * data/discovered/<id>.json, and prints a validation summary table.
 *
 * Usage:
 *   MOCK=true  npx tsx scripts/refresh_discovery.ts   # seed committed cache
 *   MOCK=false npx tsx scripts/refresh_discovery.ts   # live run after uploading docs
 *
 * Exit 0 always (print errors per-row; don't abort the whole run on one failure).
 */

import { registry } from '../lib/reversals/registry';
import { discover } from '../lib/radar';

interface Row {
  id: string;
  source: string;
  trialMatch: boolean;
  supersededMatch: boolean;
  currentMatch: boolean;
  error?: string;
}

function matchesTrial(discovered: string, expected: string): boolean {
  const d = discovered.toLowerCase();
  const e = expected.toLowerCase();
  return d.includes(e) || e.includes(d);
}

async function main() {
  console.log(`\nRefreshing discovery cache (MOCK=${process.env.MOCK ?? 'unset'})...\n`);

  const rows: Row[] = [];
  let matched = 0;

  for (const mod of registry) {
    try {
      const candidate = await discover(mod.id, { force: true });

      const trialMatch = matchesTrial(candidate.pivotalTrial.name, mod.pivotalTrial.name);
      const supersededMatch = candidate.supersededYear === mod.supersededYear;
      const currentMatch = candidate.currentYear === mod.currentYear;

      if (trialMatch && supersededMatch && currentMatch) matched++;

      rows.push({
        id: mod.id,
        source: candidate.source,
        trialMatch,
        supersededMatch,
        currentMatch,
      });
    } catch (err) {
      rows.push({
        id: mod.id,
        source: 'error',
        trialMatch: false,
        supersededMatch: false,
        currentMatch: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  // Print summary table
  const col = (s: string, w: number) => s.padEnd(w);
  const bool = (b: boolean) => (b ? 'yes' : 'no ');

  console.log(
    col('id', 14) +
    col('source', 8) +
    col('trial', 8) +
    col('suprYear', 10) +
    col('currYear', 10) +
    'error',
  );
  console.log('-'.repeat(60));

  for (const r of rows) {
    console.log(
      col(r.id, 14) +
      col(r.source, 8) +
      bool(r.trialMatch) + '     ' +
      bool(r.supersededMatch) + '       ' +
      bool(r.currentMatch) + '       ' +
      (r.error ?? ''),
    );
  }

  console.log('');
  console.log(`Result: ${matched}/${registry.length} re-discovered (all fields match registry).`);
  console.log('');

  process.exit(0);
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
