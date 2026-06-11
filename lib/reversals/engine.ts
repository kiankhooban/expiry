import type { Patient, ReversalModule, Flag } from './types';

export function assessPatient(p: Patient, modules: ReversalModule[]): Flag[] {
  const flags: Flag[] = [];
  for (const m of modules) {
    const r = m.applies(p);
    if (r.flagged) {
      flags.push({
        moduleId: m.id,
        domain: m.domain,
        title: m.title,
        severity: m.severity,
        reason: r.reason,
        pivotalTrial: m.pivotalTrial,
        supersededYear: m.supersededYear,
        currentYear: m.currentYear,
        oldRecommendation: m.oldRecommendation,
        currentRecommendation: m.currentRecommendation,
        sources: m.sources,
      });
    }
  }
  return flags;
}

export function assessCohort(
  patients: Patient[],
  modules: ReversalModule[]
): { patient: Patient; flags: Flag[] }[] {
  return patients.map((p) => ({ patient: p, flags: assessPatient(p, modules) }));
}
