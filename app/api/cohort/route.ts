/**
 * app/api/cohort/route.ts
 *
 * GET /api/cohort
 * Deterministic, zero LLM/network calls.
 * Runs the reversal engine over the full cohort and returns the summary.
 */

import { patients } from '@/data/cohort';
import { registry } from '@/lib/reversals/registry';
import { assessCohort } from '@/lib/reversals/engine';
import { summarizeCohort } from '@/lib/cohort-summary';

export async function GET() {
  const results = assessCohort(patients, registry);
  const summary = summarizeCohort(results);
  return Response.json(summary);
}
