import type { ReversalModule, Patient } from '../types';

export const pciModule: ReversalModule = {
  id: 'pci',
  domain: 'Cardiology',
  title: 'Routine PCI for stable coronary artery disease',
  oldRecommendation: 'Routine PCI and stenting for significant angiographic stenoses (> 70%) in stable CAD to prevent death and myocardial infarction (Pre-2007 consensus).',
  currentRecommendation: 'ACC/AHA Guidelines: Optimal medical therapy (OMT) is the primary management strategy for stable ischemic heart disease. PCI is indicated strictly for refractory anginal symptom relief, not mortality reduction.',
  pivotalTrial: {
    name: 'COURAGE',
    year: 2007,
    keyStat: 'PCI + OMT showed no difference in all-cause death or nonfatal MI compared to OMT alone (19.0% vs. 18.5%, p=NS).',
  },
  supersededYear: 2007,
  currentYear: 2023,
  sources: [
    'https://www.acc.org/latest-in-cardiology/clinical-trials/2014/09/13/15/11/courage',
    'https://www.surgeons.org/-/media/Files/Exams/COURAGE-Boden-et-al-NEJM-2007.pdf',
  ],
  severity: 'moderate',
  applies(p: Patient) {
    const flagged = p.conditions.stableCAD && p.orders.electivePCIReferralStableCAD;
    return {
      flagged,
      reason: flagged
        ? 'Elective PCI referral for stable CAD; COURAGE 2007 showed no mortality benefit over OMT alone. Recommend OMT-first review before proceeding.'
        : '',
    };
  },
};
