import type { ReversalModule, Patient } from '../types';

export const hrtModule: ReversalModule = {
  id: 'hrt',
  domain: 'Endocrinology',
  title: 'Hormone therapy for chronic disease prevention',
  oldRecommendation: 'Estrogen or combined estrogen/progestin hormone therapy widely prescribed for cardioprotection and chronic disease prevention (Pre-2002 consensus).',
  currentRecommendation: 'USPSTF (2022): Grade D recommendation against the use of systemic combined estrogen/progestin or estrogen alone for the primary prevention of chronic conditions.',
  pivotalTrial: {
    name: 'WHI',
    year: 2002,
    keyStat: 'Combined CEE+MPA increased CHD (HR 1.18), stroke (HR 1.31), and invasive breast cancer (HR 1.26; 95% CI 1.00-1.59). Estrogen alone increased stroke risk without CHD benefit.',
  },
  supersededYear: 2002,
  currentYear: 2022,
  sources: [
    'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/menopausal-hormone-therapy-preventive-medication',
    'https://www.whi.org/study/BA4',
  ],
  severity: 'high',
  applies(p: Patient) {
    const flagged = p.medications.systemicHRT && p.conditions.menopausal && !p.conditions.vasomotorSymptoms;
    return {
      flagged,
      reason: flagged
        ? 'Systemic HRT in an asymptomatic menopausal patient; chronic disease prevention use reversed by WHI 2002 and USPSTF 2022 (Grade D).'
        : '',
    };
  },
};
