import type { ReversalModule, Patient } from '../types';

export const class1cModule: ReversalModule = {
  id: 'class1c',
  domain: 'Cardiology',
  title: 'Class 1C antiarrhythmics post-myocardial infarction',
  oldRecommendation: 'Routine use of Class 1C antiarrhythmics to suppress PVCs following myocardial infarction to prevent sudden death (Pre-1989 standard of care).',
  currentRecommendation: 'ACC/AHA guidelines: Absolute contraindication for Class 1C antiarrhythmics (flecainide, encainide) in patients with prior MI or structural heart disease.',
  pivotalTrial: {
    name: 'CAST',
    year: 1989,
    keyStat: 'Flecainide and Encainide increased cardiovascular mortality risk 2.5 times (RR 2.5; 95% CI 1.7-8.5) compared to placebo.',
  },
  supersededYear: 1989,
  currentYear: 1992,
  sources: [
    'https://www.acc.org/latest-in-cardiology/clinical-trials/2010/02/23/18/58/cast',
  ],
  severity: 'critical',
  applies(p: Patient) {
    const structuralDisease =
      p.conditions.priorMI ||
      p.conditions.stableCAD ||
      (p.observations.lvef !== null && p.observations.lvef < 40);
    const flagged = p.medications.class1C && structuralDisease;
    return {
      flagged,
      reason: flagged
        ? 'Class 1C antiarrhythmic (flecainide/encainide) contraindicated: patient has structural heart disease or prior MI; CAST 1989 showed 2.5x increase in cardiovascular mortality.'
        : '',
    };
  },
};
