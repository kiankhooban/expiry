/**
 * tests/cohort-summary.test.ts
 *
 * Unit tests for the pure summarizeCohort function.
 */

import { describe, it, expect } from 'vitest';
import { summarizeCohort } from '@/lib/cohort-summary';
import type { Patient, Flag } from '@/lib/reversals/types';

function makePatient(id: string, overrides: Partial<Patient> = {}): Patient {
  return {
    id,
    name: `Patient ${id}`,
    age: 55,
    sex: 'male',
    race: 'white',
    conditions: {
      priorMI: false, ischemicStroke: false, angina: false, revascularization: false,
      heartFailure: false, ckd: false, type2Diabetes: false, stableCAD: false,
      kneeOA: false, degenerativeMeniscalTear: false, renalArteryStenosis: false,
      hysterectomy: false, menopausal: false, vasomotorSymptoms: false,
    },
    medications: {
      aspirin: false, anticoagulantOrNsaid: false, insulinOrSulfonylurea: false,
      systemicHRT: false, class1C: false, betaBlockerChronic: false, antihypertensiveCount: 0,
    },
    observations: {
      ascvdRiskPct: 5, hba1c: null, lvef: null, o2sat: null,
      systolicBP: null, totalChol: null, hdl: null, smoker: false, kellgrenLawrenceGrade: null,
    },
    orders: {
      pendingPSAScreen: false, scheduledNoncardiacSurgery: false, betaBlockerNaive: false,
      electivePCIReferralStableCAD: false, renalStentReferral: false, oxygenOrderInMI: false,
    },
    ...overrides,
  };
}

function makeFlag(overrides: Partial<Flag> = {}): Flag {
  return {
    moduleId: 'aspirin',
    domain: 'Cardiology',
    title: 'Aspirin for primary CVD prevention',
    severity: 'high',
    reason: 'Age >= 60, on aspirin, no secondary prevention indication.',
    pivotalTrial: { name: 'ASPREE', year: 2018, keyStat: 'No CVD benefit, increased bleeding.' },
    supersededYear: 2016,
    currentYear: 2022,
    oldRecommendation: 'Old rec',
    currentRecommendation: 'New rec',
    sources: ['https://example.com'],
    ...overrides,
  };
}

describe('summarizeCohort', () => {
  it('totalPatients equals input length', () => {
    const p1 = makePatient('p1');
    const p2 = makePatient('p2');
    const summary = summarizeCohort([
      { patient: p1, flags: [makeFlag()] },
      { patient: p2, flags: [] },
    ]);
    expect(summary.totalPatients).toBe(2);
  });

  it('flaggedPatients counts only patients with >= 1 flag', () => {
    const summary = summarizeCohort([
      { patient: makePatient('p1'), flags: [makeFlag()] },
      { patient: makePatient('p2'), flags: [] },
      { patient: makePatient('p3'), flags: [] },
    ]);
    expect(summary.flaggedPatients).toBe(1);
  });

  it('rows contains all patients with a status field', () => {
    const summary = summarizeCohort([
      { patient: makePatient('p1'), flags: [makeFlag()] },
      { patient: makePatient('p2'), flags: [] },
      { patient: makePatient('p3'), flags: [] },
    ]);
    expect(summary.rows).toHaveLength(3);
    const byId = Object.fromEntries(summary.rows.map((r) => [r.patientId, r]));
    expect(byId['p1'].status).toBe('flagged');
    expect(byId['p2'].status).toBe('clear');
    expect(byId['p3'].status).toBe('clear');
  });

  it('clear rows have zero flags and empty severities/domains', () => {
    const summary = summarizeCohort([
      { patient: makePatient('p2'), flags: [] },
    ]);
    const row = summary.rows[0];
    expect(row.flagCount).toBe(0);
    expect(row.severities).toEqual([]);
    expect(row.domains).toEqual([]);
  });

  it('sorts flagged patients before clear patients', () => {
    const summary = summarizeCohort([
      { patient: makePatient('clear1'), flags: [] },
      { patient: makePatient('flagged1'), flags: [makeFlag()] },
    ]);
    expect(summary.rows[0].patientId).toBe('flagged1');
    expect(summary.rows[1].patientId).toBe('clear1');
  });

  it('severityCounts sums to totalFlags', () => {
    const flags = [
      makeFlag({ severity: 'critical' }),
      makeFlag({ severity: 'high' }),
      makeFlag({ severity: 'moderate' }),
    ];
    const summary = summarizeCohort([{ patient: makePatient('p1'), flags }]);
    const { critical, high, moderate } = summary.severityCounts;
    expect(critical + high + moderate).toBe(summary.totalFlags);
    expect(summary.totalFlags).toBe(3);
  });

  it('topSeverity is critical when any flag is critical', () => {
    const flags = [
      makeFlag({ severity: 'high' }),
      makeFlag({ severity: 'critical' }),
    ];
    const summary = summarizeCohort([{ patient: makePatient('p1'), flags }]);
    expect(summary.rows[0].topSeverity).toBe('critical');
  });

  it('topSeverity is high when no critical flag present', () => {
    const flags = [makeFlag({ severity: 'moderate' }), makeFlag({ severity: 'high' })];
    const summary = summarizeCohort([{ patient: makePatient('p1'), flags }]);
    expect(summary.rows[0].topSeverity).toBe('high');
  });

  it('rows sorted criticals first, then by flagCount descending', () => {
    const pA = makePatient('pA');
    const pB = makePatient('pB');
    const pC = makePatient('pC');
    const summary = summarizeCohort([
      { patient: pA, flags: [makeFlag({ severity: 'high' })] },
      { patient: pB, flags: [makeFlag({ severity: 'critical' }), makeFlag({ severity: 'critical' })] },
      { patient: pC, flags: [makeFlag({ severity: 'critical' })] },
    ]);
    expect(summary.rows[0].patientId).toBe('pB');
    expect(summary.rows[1].patientId).toBe('pC');
    expect(summary.rows[2].patientId).toBe('pA');
  });

  it('domainsAffected counts distinct domains across all flags', () => {
    const flags = [
      makeFlag({ domain: 'Cardiology' }),
      makeFlag({ domain: 'Endocrinology' }),
      makeFlag({ domain: 'Cardiology' }),
    ];
    const summary = summarizeCohort([{ patient: makePatient('p1'), flags }]);
    expect(summary.domainsAffected).toBe(2);
  });

  it('empty cohort returns all zeros', () => {
    const summary = summarizeCohort([]);
    expect(summary.totalPatients).toBe(0);
    expect(summary.flaggedPatients).toBe(0);
    expect(summary.totalFlags).toBe(0);
    expect(summary.domainsAffected).toBe(0);
    expect(summary.rows.length).toBe(0);
    expect(summary.severityCounts).toEqual({ critical: 0, high: 0, moderate: 0 });
  });

  it('rows entry has correct flagCount', () => {
    const flags = [makeFlag(), makeFlag(), makeFlag()];
    const summary = summarizeCohort([{ patient: makePatient('p1'), flags }]);
    expect(summary.rows[0].flagCount).toBe(3);
  });

  it('clear rows are sorted alphabetically by patientId', () => {
    const summary = summarizeCohort([
      { patient: makePatient('z-clear'), flags: [] },
      { patient: makePatient('a-clear'), flags: [] },
    ]);
    const clearRows = summary.rows.filter((r) => r.status === 'clear');
    expect(clearRows[0].patientId).toBe('a-clear');
    expect(clearRows[1].patientId).toBe('z-clear');
  });
});
