import type { ReversalModule, Patient } from '../types';

export const arthroscopyModule: ReversalModule = {
  id: 'arthroscopy',
  domain: 'Orthopedics',
  title: 'Arthroscopic partial meniscectomy for degenerative knee OA',
  oldRecommendation: 'Routine arthroscopic debridement and partial meniscectomy for pain relief in degenerative knee osteoarthritis.',
  currentRecommendation: 'AAOS Guidelines: Non-operative management (physical therapy, NSAIDs, weight loss) is strongly recommended over arthroscopy for patients with degenerative meniscal tears and OA.',
  pivotalTrial: {
    name: 'Moseley',
    year: 2002,
    keyStat: 'Sham-controlled surgery showed no benefit over placebo or physical therapy in pain or functional outcomes at 2 years.',
  },
  supersededYear: 2002,
  currentYear: 2022,
  sources: [
    'https://pubmed.ncbi.nlm.nih.gov/12110735/',
    'https://www.aaos.org/globalassets/quality-and-practice-resources/acute-meniscal-pathology/amp-cpg.pdf',
  ],
  severity: 'moderate',
  applies(p: Patient) {
    const flagged =
      p.conditions.kneeOA &&
      p.conditions.degenerativeMeniscalTear &&
      p.age > 50 &&
      p.observations.kellgrenLawrenceGrade !== null &&
      p.observations.kellgrenLawrenceGrade >= 2;
    return {
      flagged,
      reason: flagged
        ? `Arthroscopic meniscectomy referral for knee OA patient age ${p.age} with Kellgren-Lawrence grade ${p.observations.kellgrenLawrenceGrade}; Moseley 2002 sham RCT showed no benefit over placebo.`
        : '',
    };
  },
};
