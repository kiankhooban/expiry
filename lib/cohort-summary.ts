/**
 * lib/cohort-summary.ts
 *
 * Pure synchronous function: turns engine output into the dashboard view model.
 * No fs, no fetch, no env. Zero LLM/network calls.
 */

import type { Patient, Flag, Severity } from '@/lib/reversals/types';

const SEVERITY_RANK: Record<Severity, number> = { critical: 0, high: 1, moderate: 2 };

function topSeverity(flags: Flag[]): Severity {
  return flags.reduce<Severity>((best, f) => {
    return SEVERITY_RANK[f.severity] < SEVERITY_RANK[best] ? f.severity : best;
  }, 'moderate');
}

export interface CohortRow {
  patientId: string;
  name: string;
  age: number;
  sex: Patient['sex'];
  flagCount: number;
  severities: Severity[];
  topSeverity: Severity;
  domains: string[];
}

export interface CohortSummary {
  totalPatients: number;
  flaggedPatients: number;
  totalFlags: number;
  domainsAffected: number;
  severityCounts: { critical: number; high: number; moderate: number };
  rows: CohortRow[];
}

export function summarizeCohort(
  results: { patient: Patient; flags: Flag[] }[],
): CohortSummary {
  const totalPatients = results.length;

  const flaggedResults = results.filter((r) => r.flags.length > 0);
  const flaggedPatients = flaggedResults.length;

  let totalFlags = 0;
  const allDomains = new Set<string>();
  const severityCounts = { critical: 0, high: 0, moderate: 0 };

  for (const { flags } of results) {
    totalFlags += flags.length;
    for (const f of flags) {
      allDomains.add(f.domain);
      severityCounts[f.severity]++;
    }
  }

  const rows: CohortRow[] = flaggedResults.map(({ patient, flags }) => {
    const top = topSeverity(flags);
    const patientDomains = [...new Set(flags.map((f) => f.domain))];
    return {
      patientId: patient.id,
      name: patient.name,
      age: patient.age,
      sex: patient.sex,
      flagCount: flags.length,
      severities: flags.map((f) => f.severity),
      topSeverity: top,
      domains: patientDomains,
    };
  });

  // Sort: criticals first (by severity rank), then by flagCount descending.
  rows.sort((a, b) => {
    const rankDiff = SEVERITY_RANK[a.topSeverity] - SEVERITY_RANK[b.topSeverity];
    if (rankDiff !== 0) return rankDiff;
    return b.flagCount - a.flagCount;
  });

  return {
    totalPatients,
    flaggedPatients,
    totalFlags,
    domainsAffected: allDomains.size,
    severityCounts,
    rows,
  };
}
