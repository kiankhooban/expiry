/**
 * app/api/explain/route.ts
 *
 * POST /api/explain
 * On-demand, LLM-grounded rationale for a specific (patient, module) pair.
 * In mock mode: deterministic, zero network calls.
 * In live mode: calls Foundry IQ.
 *
 * Server-only: never exposes env secrets.
 */

import { patients } from '@/data/cohort';
import { registry } from '@/lib/reversals/registry';
import { discover } from '@/lib/radar';
import { isMock, foundryRetrieve, mapActivityToTrace } from '@/lib/agent';
import type { TraceStep } from '@/lib/types';

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'invalid json' }, { status: 400 });
  }

  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return Response.json({ error: 'invalid json' }, { status: 400 });
  }
  const b = body as Record<string, unknown>;
  const patientId = b.patientId;
  const moduleId = b.moduleId;

  if (typeof patientId !== 'string' || !patientId.trim()) {
    return Response.json({ error: 'missing or blank patientId' }, { status: 400 });
  }
  if (typeof moduleId !== 'string' || !moduleId.trim()) {
    return Response.json({ error: 'missing or blank moduleId' }, { status: 400 });
  }

  const patient = patients.find((p) => p.id === patientId.trim());
  if (!patient) {
    return Response.json({ error: 'Unknown patient id' }, { status: 400 });
  }

  const module = registry.find((m) => m.id === moduleId.trim());
  if (!module) {
    return Response.json({ error: 'Unknown reversal id' }, { status: 400 });
  }

  const assessment = module.applies(patient);
  if (!assessment.flagged) {
    return Response.json({ error: 'patient is not flagged by this reversal' }, { status: 400 });
  }

  try {
    if (isMock()) {
      const candidate = await discover(moduleId.trim());
      const rationale =
        `${patient.name} (age ${patient.age}, ${patient.sex}) is flagged for "${module.title}". ` +
        `Reason: ${assessment.reason}. ` +
        `The ${candidate.pivotalTrial.name} trial (${candidate.pivotalTrial.year}) showed: ` +
        `${candidate.pivotalTrial.keyStat}. ` +
        `This reversed the prior guidance ("${candidate.oldRecommendation.slice(0, 100)}...") ` +
        `in favour of: "${candidate.currentRecommendation.slice(0, 100)}...". ` +
        `Evidence: ${candidate.evidence}`;

      return Response.json({
        rationale,
        activity: candidate.activity as TraceStep[],
        sources: module.sources,
        source: 'mock',
      });
    }

    // Live mode: call Foundry IQ
    const query =
      `Patient: ${patient.name}, age ${patient.age}, sex ${patient.sex}. ` +
      `Reversal domain: ${module.domain}. Reversal: ${module.title}. ` +
      `The patient was flagged because: ${assessment.reason}. ` +
      `Explain why current guidelines no longer support this practice, citing the pivotal evidence.`;

    let result: { answerText: string; activity: unknown[]; references: unknown[] };
    try {
      result = await foundryRetrieve(query);
    } catch {
      // Foundry IQ unavailable: degrade to deterministic rationale, never 500.
      const fallbackRationale =
        `${patient.name} (age ${patient.age}, ${patient.sex}) is flagged for "${module.title}". ` +
        `Reason: ${assessment.reason}. ` +
        `The ${module.pivotalTrial.name} trial (${module.pivotalTrial.year}) showed: ` +
        `${module.pivotalTrial.keyStat}. ` +
        `Current guidance: "${module.currentRecommendation}". ` +
        `Grounded explanation is temporarily unavailable; this is the deterministic rationale from the guideline registry.`;
      return Response.json({
        rationale: fallbackRationale,
        activity: [{ label: 'Grounding unavailable', detail: 'Foundry IQ retrieval failed; showing the deterministic rationale.' }] as TraceStep[],
        sources: module.sources,
        source: 'fallback',
      });
    }

    return Response.json({
      rationale: result.answerText,
      activity: mapActivityToTrace(result.activity),
      sources: module.sources,
      source: 'live',
    });
  } catch {
    return Response.json({ error: 'explanation failed' }, { status: 500 });
  }
}
