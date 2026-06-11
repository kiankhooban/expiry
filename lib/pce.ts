/**
 * 2013 ACC/AHA Pooled Cohort Equations (PCE): 10-year ASCVD risk.
 *
 * Source: Goff DC Jr et al. 2013 ACC/AHA guideline on the assessment of
 * cardiovascular risk. Circulation. 2014;129(25 Suppl 2):S49-73.
 * DOI: 10.1161/01.cir.0000437741.48606.98  (Appendix 7 coefficient table)
 *
 * Formula: risk = 1 − S0 ^ exp(individualSum − meanSum)
 * where individualSum is the dot-product of ln-transformed variables and
 * their published coefficients for the patient's sex/race group.
 * Race 'other' uses the white/other coefficients.
 */

import type { Patient } from '@/lib/types';

interface GroupCoefficients {
  lnAge: number;
  lnAgeSq: number;           // 0 if not in model
  lnTotalChol: number;
  lnAgeLnTotalChol: number;  // 0 if not in model
  lnHDL: number;
  lnAgeLnHDL: number;        // 0 if not in model
  lnSBPTreated: number;
  lnAgeLnSBPTreated: number; // 0 if not in model
  lnSBPUntreated: number;
  lnAgeLnSBPUntreated: number; // 0 if not in model
  smoker: number;
  lnAgeSmoker: number;       // 0 if not in model
  diabetes: number;
  baselineSurvival: number;  // S0 at 10 years
  meanCoeffSum: number;
}

// All coefficients from Table B (Appendix 7), Goff 2013 / Circulation 2014
const COEFFICIENTS: Record<string, GroupCoefficients> = {
  white_male: {
    lnAge:                  12.344,
    lnAgeSq:                 0,
    lnTotalChol:            11.853,
    lnAgeLnTotalChol:       -2.664,
    lnHDL:                  -7.990,
    lnAgeLnHDL:              1.769,
    lnSBPTreated:            1.797,
    lnAgeLnSBPTreated:       0,
    lnSBPUntreated:          1.764,
    lnAgeLnSBPUntreated:     0,
    smoker:                  7.837,
    lnAgeSmoker:            -1.795,
    diabetes:                0.658,
    baselineSurvival:        0.9144,
    meanCoeffSum:           61.18,
  },
  white_female: {
    lnAge:                 -29.799,
    lnAgeSq:                 4.884,
    lnTotalChol:            13.540,
    lnAgeLnTotalChol:       -3.114,
    lnHDL:                 -13.578,
    lnAgeLnHDL:              3.149,
    lnSBPTreated:            2.019,
    lnAgeLnSBPTreated:       0,
    lnSBPUntreated:          1.957,
    lnAgeLnSBPUntreated:     0,
    smoker:                  7.574,
    lnAgeSmoker:            -1.665,
    diabetes:                0.661,
    baselineSurvival:        0.9665,
    meanCoeffSum:          -29.18,
  },
  african_american_male: {
    lnAge:                   2.469,
    lnAgeSq:                 0,
    lnTotalChol:             0.302,
    lnAgeLnTotalChol:        0,
    lnHDL:                  -0.307,
    lnAgeLnHDL:              0,
    lnSBPTreated:            1.916,
    lnAgeLnSBPTreated:       0,
    lnSBPUntreated:          1.809,
    lnAgeLnSBPUntreated:     0,
    smoker:                  0.549,
    lnAgeSmoker:             0,
    diabetes:                0.645,
    baselineSurvival:        0.8954,
    meanCoeffSum:           19.54,
  },
  african_american_female: {
    lnAge:                  17.114,
    lnAgeSq:                 0,
    lnTotalChol:             0.940,
    lnAgeLnTotalChol:        0,
    lnHDL:                 -18.920,
    lnAgeLnHDL:              4.475,
    lnSBPTreated:           29.291,
    lnAgeLnSBPTreated:      -6.432,
    lnSBPUntreated:         27.820,
    lnAgeLnSBPUntreated:    -6.087,
    smoker:                  0.691,
    lnAgeSmoker:             0,
    diabetes:                0.874,
    baselineSurvival:        0.9533,
    meanCoeffSum:           86.61,
  },
};

function groupKey(sex: Patient['sex'], race: Patient['race']): string {
  const r = race === 'african_american' ? 'african_american' : 'white';
  return `${r}_${sex}`;
}

function individualSum(p: Patient, c: GroupCoefficients): number {
  const lnA   = Math.log(p.age);
  const lnTC  = Math.log(p.totalCholesterol);
  const lnHDL = Math.log(p.hdl);
  const lnSBP = Math.log(p.systolicBP);
  const smk   = p.smoker ? 1 : 0;
  const diab  = p.diabetes ? 1 : 0;

  let sum = 0;
  sum += c.lnAge           * lnA;
  sum += c.lnAgeSq         * lnA * lnA;
  sum += c.lnTotalChol     * lnTC;
  sum += c.lnAgeLnTotalChol * lnA * lnTC;
  sum += c.lnHDL           * lnHDL;
  sum += c.lnAgeLnHDL      * lnA * lnHDL;

  if (p.treatedHypertension) {
    sum += c.lnSBPTreated       * lnSBP;
    sum += c.lnAgeLnSBPTreated  * lnA * lnSBP;
  } else {
    sum += c.lnSBPUntreated      * lnSBP;
    sum += c.lnAgeLnSBPUntreated * lnA * lnSBP;
  }

  sum += c.smoker      * smk;
  sum += c.lnAgeSmoker * lnA * smk;
  sum += c.diabetes    * diab;

  return sum;
}

/**
 * Returns the 10-year ASCVD risk as a percentage (0-100),
 * rounded to 1 decimal place and clamped to [0, 100].
 */
export function tenYearASCVDRisk(p: Patient): number {
  const key = groupKey(p.sex, p.race);
  const c   = COEFFICIENTS[key];

  const indSum  = individualSum(p, c);
  const rawRisk = 1 - Math.pow(c.baselineSurvival, Math.exp(indSum - c.meanCoeffSum));

  const pct = rawRisk * 100;
  const clamped = Math.min(100, Math.max(0, pct));
  return Math.round(clamped * 10) / 10;
}
