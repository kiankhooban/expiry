import type { ReversalModule, Patient } from '../types';

export const renalStentModule: ReversalModule = {
  id: 'renalStent',
  domain: 'Nephrology',
  title: 'Renal artery stenting for atherosclerotic renal artery stenosis',
  oldRecommendation: 'Routine angioplasty and stenting for significant atherosclerotic renal artery stenosis to treat refractory hypertension and preserve kidney function.',
  currentRecommendation: 'ACC/AHA Guidelines: Comprehensive medical therapy is the foundational treatment. Stenting provides no incremental benefit over medical therapy for most patients.',
  pivotalTrial: {
    name: 'CORAL',
    year: 2014,
    keyStat: 'Renal artery stenting added to medical therapy yielded no significant difference in CV/renal events (35.1% vs. 35.8%, HR 0.94; 95% CI 0.76-1.17) compared to medical therapy alone.',
  },
  supersededYear: 2014,
  currentYear: 2014,
  sources: [
    'https://www.acc.org/latest-in-cardiology/clinical-trials/2014/02/14/23/31/coral',
    'http://www.nejm.org/doi/full/10.1056/NEJMoa1310753',
  ],
  severity: 'moderate',
  applies(p: Patient) {
    const flagged = p.conditions.renalArteryStenosis && p.orders.renalStentReferral;
    return {
      flagged,
      reason: flagged
        ? 'Renal artery stent referral for ARAS patient; CORAL 2014 showed no benefit over medical therapy alone (35.1% vs. 35.8% events, p=NS).'
        : '',
    };
  },
};
