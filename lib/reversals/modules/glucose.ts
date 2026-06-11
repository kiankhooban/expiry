import type { ReversalModule, Patient } from '../types';

export const glucoseModule: ReversalModule = {
  id: 'glucose',
  domain: 'Endocrinology',
  title: 'Intensive glucose control in Type 2 diabetes',
  oldRecommendation: 'Universal tight glycemic control targeting HbA1c < 7.0% or < 6.0% for macrovascular risk reduction (ADA, pre-2008).',
  currentRecommendation: 'ADA (Current Standards of Care): Individualized HbA1c goals. Generally < 7.0%, but less stringent targets (< 8.0%) strictly recommended for older adults with extensive comorbidities or high hypoglycemic risk.',
  pivotalTrial: {
    name: 'ACCORD',
    year: 2008,
    keyStat: 'Intensive target (< 6.0%) increased all-cause mortality (HR 1.22; 95% CI 1.01-1.46) and cardiovascular mortality (HR 1.35; 95% CI 1.04-1.76) compared to standard control (7.0-7.9%).',
  },
  supersededYear: 2008,
  currentYear: 2025,
  sources: [
    'https://diabetesjournals.org/care/article/48/Supplement_1/S128/157561/6-Glycemic-Goals-and-Hypoglycemia-Standards-of',
    'https://pubmed.ncbi.nlm.nih.gov/18539917/',
  ],
  severity: 'high',
  applies(p: Patient) {
    const flagged =
      p.conditions.type2Diabetes &&
      p.age >= 65 &&
      p.medications.insulinOrSulfonylurea &&
      p.observations.hba1c !== null &&
      p.observations.hba1c < 7.0;
    return {
      flagged,
      reason: flagged
        ? `T2DM patient age ${p.age} on insulin/sulfonylurea with HbA1c ${p.observations.hba1c} < 7.0%; intensive control in elderly reversed by ACCORD 2008 (increased mortality).`
        : '',
    };
  },
};
