import type { ReversalModule, Patient } from '../types';

export const oxygenModule: ReversalModule = {
  id: 'oxygen',
  domain: 'Cardiology',
  title: 'Supplemental oxygen in normoxemic acute MI',
  oldRecommendation: 'Universal administration of high-flow supplemental oxygen to all patients with suspected acute myocardial infarction, regardless of baseline saturation.',
  currentRecommendation: 'ESC/ACC/AHA Guidelines (2017): Supplemental oxygen is indicated only if the patient presents with frank hypoxemia (arterial oxygen saturation < 90%).',
  pivotalTrial: {
    name: 'DETO2X-AMI',
    year: 2017,
    keyStat: 'No reduction in 1-year all-cause mortality (5.0% vs. 5.1%, HR 0.97, p=NS) or rehospitalization with routine oxygen in normoxemic MI patients.',
  },
  supersededYear: 2017,
  currentYear: 2017,
  sources: [
    'https://www.tctmd.com/news/supplemental-oxygen-provides-no-benefit-patients-suspected-mi-deto2x-ami',
    'https://pubmed.ncbi.nlm.nih.gov/28844200/',
  ],
  severity: 'moderate',
  applies(p: Patient) {
    const flagged =
      p.orders.oxygenOrderInMI &&
      p.observations.o2sat !== null &&
      p.observations.o2sat >= 90;
    return {
      flagged,
      reason: flagged
        ? `Oxygen ordered in MI patient with O2 sat ${p.observations.o2sat}% (normoxemic); DETO2X-AMI 2017 showed no mortality benefit and potential harm in normoxemic patients.`
        : '',
    };
  },
};
