import type { ReversalModule, Patient } from '../types';

export const psaModule: ReversalModule = {
  id: 'psa',
  domain: 'Oncology',
  title: 'PSA screening in men aged 70+',
  oldRecommendation: 'Routine annual PSA screening for all men beginning at age 50 (ACS/AUA early 2000s).',
  currentRecommendation: 'USPSTF (2018): Grade C (individualized shared decision) for men aged 55-69. Grade D (do not screen) for men >= 70 years.',
  pivotalTrial: {
    name: 'ERSPC/PLCO',
    year: 2009,
    keyStat: 'High rates of overdiagnosis (20-50%); minimal absolute mortality reduction (1.3 deaths prevented per 1,000 screened); severe treatment morbidity (incontinence, erectile dysfunction).',
  },
  supersededYear: 2012,
  currentYear: 2018,
  sources: [
    'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/prostate-cancer-screening',
    'https://www.uspreventiveservicestaskforce.org/Home/GetFileByToken/-BbKrbuLt9RAPvf3BQrUMW',
  ],
  severity: 'critical',
  applies(p: Patient) {
    const flagged = p.sex === 'male' && p.age >= 70 && p.orders.pendingPSAScreen;
    return {
      flagged,
      reason: flagged
        ? `PSA screen ordered for male patient age ${p.age}; USPSTF 2018 Grade D recommends against screening at age 70+ due to overdiagnosis and treatment harms outweighing benefit.`
        : '',
    };
  },
};
