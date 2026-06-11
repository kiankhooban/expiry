import type { ReversalModule, Patient } from '../types';

export const aspirinModule: ReversalModule = {
  id: 'aspirin',
  domain: 'Cardiology',
  title: 'Aspirin for primary CVD prevention',
  oldRecommendation: 'Routine low-dose aspirin for primary prevention in adults 50-59 years with >= 10% 10-year ASCVD risk (USPSTF, 2016).',
  currentRecommendation: 'USPSTF (2022): Grade D against initiating aspirin for primary prevention in adults >= 60 years. Grade C (individualized decision) for adults 40-59 years with >= 10% ASCVD risk.',
  pivotalTrial: {
    name: 'ASPREE',
    year: 2018,
    keyStat: 'Increased major hemorrhage (HR 1.38; 95% CI 1.18-1.62) and higher all-cause mortality (5.9% vs. 5.7%) in elderly patients, with no CVD benefit.',
  },
  supersededYear: 2016,
  currentYear: 2022,
  sources: [
    'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/aspirin-to-prevent-cardiovascular-disease-preventive-medication',
    'https://www.acc.org/latest-in-cardiology/ten-points-to-remember/2022/04/25/21/07/uspstf-report-on-aspirin',
  ],
  severity: 'high',
  applies(p: Patient) {
    const secondary = p.conditions.priorMI || p.conditions.ischemicStroke || p.conditions.angina || p.conditions.revascularization;
    const flagged = !secondary && p.age >= 60 && p.medications.aspirin;
    return {
      flagged,
      reason: flagged
        ? 'On aspirin for primary prevention at age 60+, reversed by USPSTF 2022 (Grade D).'
        : '',
    };
  },
};
