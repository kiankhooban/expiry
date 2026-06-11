import type { ReversalModule, Patient } from '../types';

export const perioBetaModule: ReversalModule = {
  id: 'perioBeta',
  domain: 'Perioperative Medicine',
  title: 'Perioperative beta-blockers for noncardiac surgery',
  oldRecommendation: 'Routine, acute initiation of beta-blockers immediately prior to noncardiac surgery in patients at risk for cardiovascular events to prevent perioperative MI.',
  currentRecommendation: '2014 ACC/AHA Guidelines: Routine acute initiation of beta-blockers on the day of surgery in beta-blocker-naive patients is strictly not recommended.',
  pivotalTrial: {
    name: 'POISE',
    year: 2008,
    keyStat: 'Metoprolol reduced MI but doubled stroke risk (HR 2.17; 95% CI 1.26-3.74) and increased all-cause mortality (HR 1.33; 95% CI 1.03-1.74) due to hypotension and bradycardia.',
  },
  supersededYear: 2008,
  currentYear: 2014,
  sources: [
    'https://www.ahajournals.org/doi/10.1161/cir.0000000000000106',
    'https://pubmed.ncbi.nlm.nih.gov/18479744/',
  ],
  severity: 'high',
  applies(p: Patient) {
    const flagged =
      p.orders.scheduledNoncardiacSurgery &&
      p.orders.betaBlockerNaive &&
      !p.medications.betaBlockerChronic;
    return {
      flagged,
      reason: flagged
        ? 'Beta-blocker-naive patient scheduled for noncardiac surgery; acute initiation reversed by POISE 2008 (doubled stroke risk HR 2.17, increased all-cause mortality).'
        : '',
    };
  },
};
