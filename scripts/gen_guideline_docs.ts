/**
 * gen_guideline_docs.ts
 *
 * Generates SUPERSEDED and CURRENT guideline markdown docs for each reversal
 * module, writing them into data/guidelines/.
 *
 * Run: npx tsx scripts/gen_guideline_docs.ts
 *
 * Aspirin is skipped because four hand-curated docs already cover it:
 *   data/guidelines/uspstf-2016-aspirin.md
 *   data/guidelines/uspstf-2022-aspirin.md
 *   data/guidelines/aafp-2022-aspirin-summary.md
 *   data/guidelines/acc-aha-primary-prevention-aspirin.md
 *
 * For every other domain the script writes:
 *   data/guidelines/<id>-superseded-<supersededYear>.md
 *   data/guidelines/<id>-current-<currentYear>.md
 */

import * as fs from 'fs';
import * as path from 'path';
import { registry } from '../lib/reversals/registry';

// ---------------------------------------------------------------------------
// Per-domain prose content derived from the corpus and registry metadata.
// Fields:
//   oldRationale    - why the old practice made sense at the time
//   supersededWhy   - what the pivotal trial showed and why it ended the practice
//   currentDetail   - plain-language description of the current recommendation
//   patientCriteria - who the reversal applies to in plain language
// ---------------------------------------------------------------------------

interface DomainProse {
  oldRationale: string;
  supersededWhy: string;
  currentDetail: string;
  patientCriteria: string;
}

const prose: Record<string, DomainProse> = {
  hrt: {
    oldRationale:
      'Estrogen and combined estrogen-progestin formulations were prescribed to asymptomatic postmenopausal women for the primary prevention of coronary heart disease, osteoporosis, and other chronic conditions. Observational cohorts from the 1980s and 1990s showed fewer coronary events in hormone-therapy users, and estrogen was shown to raise HDL and lower LDL cholesterol. The biological rationale was considered robust and guidelines promoted systemic hormone therapy broadly for disease prevention.',
    supersededWhy:
      'The Women\'s Health Initiative (WHI) randomized controlled trial, published in 2002, was terminated early because combined conjugated equine estrogens plus medroxyprogesterone acetate (CEE+MPA) was found to increase coronary heart disease (HR 1.18), invasive breast cancer (HR 1.26; 95% CI 1.00-1.59), and stroke (HR 1.31) rather than prevent them. The earlier observational benefit reflected healthy-user bias: women who sought hormone therapy were healthier at baseline. The WHI RCT evidence overturned the observational consensus and ended the use of systemic hormone therapy for chronic disease prevention.',
    currentDetail:
      'The USPSTF (2022) issues a Grade D recommendation against the use of systemic combined estrogen-progestin or estrogen alone for the primary prevention of chronic conditions in postmenopausal persons. This applies to asymptomatic use for cardioprotection, dementia prevention, or general anti-aging. Hormone therapy remains appropriate and effective for the short-term management of documented severe vasomotor symptoms (hot flashes) and vulvovaginal atrophy; that symptomatic use is explicitly outside the scope of this reversal.',
    patientCriteria:
      'Flag for avoidance: asymptomatic postmenopausal patients being newly prescribed systemic estrogen or estrogen-progestin without documented severe vasomotor symptoms. Exception: short-term use for documented perimenopausal vasomotor symptoms is acceptable.',
  },

  glucose: {
    oldRationale:
      'Guidelines in the 1990s established that lowering blood glucose reduces microvascular complications in diabetes. By extension, clinical consensus promoted aggressive glycemic targets, often HbA1c below 7.0% or even below 6.0%, with the assumption that tighter control would proportionately reduce macrovascular events including myocardial infarction, stroke, and cardiovascular mortality. This universal glucocentric approach was widely adopted and driven heavily by insulin and sulfonylurea therapy.',
    supersededWhy:
      'The ACCORD (Action to Control Cardiovascular Risk in Diabetes) trial, terminated early in 2008, enrolled 10,251 patients with Type 2 diabetes at high cardiovascular risk and randomized them to intensive glycemic control (target HbA1c below 6.0%) versus standard control (7.0-7.9%). The intensive arm was stopped after a median 3.5 years when it showed increased all-cause mortality (HR 1.22; 95% CI 1.01-1.46) and cardiovascular mortality (HR 1.35; 95% CI 1.04-1.76) with no reduction in major cardiovascular events. The excess deaths were attributed to severe hypoglycemia, substantial weight gain, and pro-arrhythmic effects of recurrent catecholamine surges. Universal tight targets are no longer appropriate.',
    currentDetail:
      'The ADA Standards of Care mandate individualized HbA1c goals. A target of below 7.0% is appropriate for most non-pregnant adults without significant comorbidities. Less stringent targets (below 8.0% or even 8.5%) are explicitly required for older adults with a history of severe hypoglycemia, limited life expectancy, extensive comorbidities, or long-standing diabetes where tight control requires intensive polypharmacy. The goal is safety alongside glycemic benefit, not surrogate normalization at the cost of mortality.',
    patientCriteria:
      'Flag for de-escalation: Type 2 diabetes patients aged 65 or older on insulin or sulfonylurea therapy with HbA1c below 7.0%, indicating a level of glycemic intensity that increases hypoglycemia risk without cardiovascular benefit in this population.',
  },

  psa: {
    oldRationale:
      'Prostate-specific antigen (PSA) testing was adopted in the 1990s and early 2000s as a routine annual screening tool for all men starting at age 50. The American Cancer Society and American Urological Association endorsed widespread screening on the premise that early detection of prostate cancer would maximize curability, intercept metastatic spread, and reduce population mortality. The biomarker was accessible, inexpensive, and the oncological logic was intuitive.',
    supersededWhy:
      'The ERSPC (European Randomized Study of Screening for Prostate Cancer) and PLCO (Prostate, Lung, Colorectal, and Ovarian) trials, with results published from 2009 onward, quantified the limitations of population-wide PSA screening. Overdiagnosis rates reached 20-50%: a substantial proportion of screen-detected cancers were indolent and would never have caused clinical harm. The absolute mortality benefit was minimal (1.3 prostate cancer deaths prevented per 1,000 men screened over 13 years in ERSPC), while treatment harms were substantial: urinary incontinence in up to 15 per 1,000 men treated and erectile dysfunction in up to 50 per 1,000. For men aged 70 and older, competing mortality risks meant the harms categorically exceeded the benefit.',
    currentDetail:
      'The USPSTF (2018) recommends a Grade C individualized shared decision-making approach for men aged 55-69: the decision to screen must be documented and made jointly with the patient after explicit discussion of overdiagnosis, biopsy complications, incontinence, and erectile dysfunction risks. For men aged 70 and older, the USPSTF issues a Grade D recommendation against PSA screening, concluding with sufficient certainty that harms outweigh benefits in this age group given competing mortality risks.',
    patientCriteria:
      'Flag for avoidance: PSA screening orders for asymptomatic male patients aged 70 or older. For men aged 55-69, require documented shared decision-making discussion of overdiagnosis and treatment harms before the order is fulfilled.',
  },

  class1c: {
    oldRationale:
      'Following myocardial infarction, scarred myocardium frequently generates premature ventricular contractions (PVCs). By the 1980s, epidemiological data had established that frequent PVCs after MI were a strong independent predictor of sudden cardiac death. Class 1C antiarrhythmics, specifically flecainide and encainide, were highly effective at suppressing these ectopic beats on ambulatory monitoring and were broadly prescribed on the assumption that eliminating the surrogate endpoint (PVCs) would prevent lethal arrhythmias and reduce mortality.',
    supersededWhy:
      'The Cardiac Arrhythmia Suppression Trial (CAST), launched in 1989, was designed to confirm the mortality benefit of Class 1C drugs in post-MI patients with asymptomatic or mildly symptomatic PVCs and reduced ejection fraction. The trial was terminated early when it discovered the opposite: flecainide and encainide increased cardiovascular mortality by 2.5 times relative to placebo (RR 2.5; 95% CI 1.7-8.5). At one year, 96% of placebo-treated patients remained free of cardiac arrest versus only 93% in the active drug arms. PVC suppression was a dangerous surrogate: the drugs were pro-arrhythmic in the presence of ischemic structural heart disease, and eliminating PVCs did not translate to mortality benefit.',
    currentDetail:
      'ACC/AHA guidelines establish an absolute contraindication for Class 1C antiarrhythmics (flecainide, encainide) in patients with prior myocardial infarction, stable coronary artery disease, or left ventricular ejection fraction below 40%. This is one of the clearest examples of a surrogate-driven reversal in cardiovascular pharmacology. Class 1C agents remain appropriate only in patients with structurally normal hearts (for example, focal atrial arrhythmias without structural disease).',
    patientCriteria:
      'Hard stop: any prescription of flecainide or encainide in a patient with a documented history of myocardial infarction, ischemic heart disease, or reduced left ventricular ejection fraction (below 40%). No exceptions; this is a Class III Harm indication.',
  },

  pci: {
    oldRationale:
      'Percutaneous coronary intervention (PCI) and stenting became standard practice in the 1990s for any angiographically significant coronary stenosis (greater than 70%), even in patients with stable coronary artery disease. The so-called "oculostenotic reflex" drove intervention upon visualization of a lesion. The assumption was that opening a narrowed artery would prevent future myocardial infarctions and reduce mortality, directly extrapolating from the proven benefit of PCI in acute MI.',
    supersededWhy:
      'The COURAGE (Clinical Outcomes Utilizing Revascularization and Aggressive Drug Evaluation) trial, published in 2007, randomized 2,287 stable CAD patients to optimal medical therapy (OMT) alone versus PCI plus OMT. After a median 4.6-year follow-up, there was no difference in the composite primary endpoint of all-cause death or nonfatal MI: 19.0% in the PCI group versus 18.5% in the OMT group (HR 1.05; 95% CI 0.87-1.27, p=NS). PCI provided superior short-term angina relief, but this benefit eroded over time. The ISCHEMIA and BARI-2D trials subsequently confirmed that stable plaque is a systemic inflammatory condition not corrected by mechanical revascularization of individual lesions.',
    currentDetail:
      'ACC/AHA guidelines (2023 Chronic Coronary Disease update) establish optimal medical therapy as the foundational first-line treatment for stable ischemic heart disease. Medical therapy includes high-intensity statins, antiplatelet agents, and antianginals (beta-blockers, calcium channel blockers). PCI is reserved for patients with refractory angina despite maximally tolerated OMT: the goal is symptom palliation, not mortality reduction. Elective PCI referrals should be preceded by documented optimization of medical therapy.',
    patientCriteria:
      'Flag for OMT-first review: elective PCI referrals for patients coded with stable coronary artery disease who are not currently on a high-intensity statin, antiplatelet agent, and antianginal. If OMT is already maximized and angina persists, PCI for symptom relief is appropriate.',
  },

  oxygen: {
    oldRationale:
      'Universal supplemental oxygen administration to all patients presenting with suspected acute myocardial infarction was a reflexive standard of care for over a century. The rationale appeared straightforward: myocardial ischemia results from oxygen deprivation, so increasing arterial oxygen content should limit infarct size and salvage dying myocardium. Nearly all emergency medical services and cardiac care protocols mandated high-flow oxygen regardless of the patient\'s baseline saturation.',
    supersededWhy:
      'The DETO2X-AMI (Determination of the Role of Oxygen in Suspected Acute Myocardial Infarction) trial, published in 2017, enrolled 6,629 normoxemic patients (oxygen saturation at or above 90%) with suspected MI and randomized them to ambient air versus supplemental oxygen at 6 L/min. There was no difference in 1-year all-cause mortality (5.0% vs. 5.1%; HR 0.97; 95% CI 0.79-1.21, p=NS), no reduction in rehospitalization for MI, and no reduction in peak troponin levels indicating final infarct size. Physiologically, hyperoxia induces paradoxical coronary vasoconstriction via reactive oxygen species, which can worsen reperfusion injury rather than help it.',
    currentDetail:
      'ESC and ACC/AHA guidelines (2017 and reaffirmed in the 2025 ACS guideline update) classify supplemental oxygen as a Class I indication only when the patient presents with frank hypoxemia: arterial oxygen saturation below 90%. For normoxemic patients, oxygen is not indicated and carries a risk of physiological harm through coronary vasoconstriction. Routine oxygen in normoxemic MI is also a form of unnecessary healthcare expenditure.',
    patientCriteria:
      'Flag for cancellation: supplemental oxygen orders in acute MI or suspected ACS patients whose most recent pulse oximetry reading is 90% or above. No oxygen indication in normoxemic patients.',
  },

  perioBeta: {
    oldRationale:
      'In the early 2000s, clinical guidelines and quality metrics promoted the aggressive initiation of beta-blockers on the morning of major noncardiac surgery for patients at cardiovascular risk. Early small-scale trials suggested that blunting the surgical sympathetic response with beta-blockade would reduce myocardial oxygen demand, stabilize vulnerable plaques, and prevent perioperative MI. Beta-blocker administration before noncardiac surgery was endorsed as a quality metric and widely adopted without large randomized evidence.',
    supersededWhy:
      'The POISE (PeriOperative ISchemic Evaluation) trial, published in 2008, enrolled 8,351 patients across 190 hospitals and tested extended-release metoprolol succinate given 2-4 hours before noncardiac surgery in beta-blocker-naive patients. While metoprolol did reduce nonfatal MI (4.2% vs. 5.7%, HR 0.73), it caused profound hemodynamic instability, increasing clinically significant hypotension (15.0% vs. 9.7%) and severe bradycardia (6.6% vs. 2.4%). This hemodynamic collapse compromised cerebral perfusion: stroke doubled (HR 2.17; 95% CI 1.26-3.74) and all-cause mortality increased (HR 1.33; 95% CI 1.03-1.74). Preventing one surrogate (nonfatal MI) while doubling stroke and increasing mortality is a net harm.',
    currentDetail:
      '2014 ACC/AHA perioperative guidelines issue a Class III (Harm) recommendation against the acute initiation of beta-blockers on the day of surgery in beta-blocker-naive patients. If perioperative beta-blockade is clinically warranted for an intermediate- or high-risk patient, it must be started weeks before surgery to allow outpatient titration and assessment of hemodynamic tolerability. Patients who are already chronically taking beta-blockers should continue their regimen perioperatively.',
    patientCriteria:
      'Flag for avoidance: first-time beta-blocker prescriptions placed within 24 hours of elective noncardiac surgery in patients with no prior chronic beta-blocker use. Patients chronically maintained on beta-blockers should continue them and are not flagged.',
  },

  arthroscopy: {
    oldRationale:
      'Arthroscopic debridement, lavage, and partial meniscectomy were routinely performed for pain relief in degenerative knee osteoarthritis. The mechanical rationale held that removing frayed meniscal fragments, smoothing rough articular surfaces, and flushing pro-inflammatory debris from the joint space would restore biomechanics and alleviate pain. Observational series appeared to confirm benefit, and the procedure became one of the most commonly performed orthopedic operations in the United States.',
    supersededWhy:
      'Moseley et al. published a sham-controlled, double-blind RCT in the New England Journal of Medicine in 2002. 180 patients with symptomatic knee OA were randomized to arthroscopic debridement, arthroscopic lavage, or a placebo surgery with identical skin incisions but no instrumentation. At all time points over a 2-year follow-up, sham surgery produced identical pain relief and functional outcomes as the active surgical groups. Subsequent trials, including AP-MENISCUS, confirmed that arthroscopic partial meniscectomy for degenerative meniscal tears provides no long-term advantage over structured physical therapy. Removing meniscal tissue may accelerate OA progression by reducing joint shock absorption.',
    currentDetail:
      'AAOS guidelines strongly recommend against routine arthroscopy with partial meniscectomy for patients with degenerative meniscal tears and mild to moderate knee osteoarthritis. Non-operative management is the definitive primary standard of care: structured physical therapy, appropriate weight management, and oral NSAIDs. Surgical consultation for arthroscopy requires documentation of at least 3-6 months of failed conservative therapy, and even then is appropriate only in the absence of established radiological OA.',
    patientCriteria:
      'Flag for avoidance: arthroscopic partial meniscectomy referrals for patients over 50 with radiological evidence of knee OA (Kellgren-Lawrence Grade 2 or higher) and a degenerative meniscal tear without documented acute traumatic mechanical locking. Conservative therapy documentation required before surgical authorization.',
  },

  renalStent: {
    oldRationale:
      'Atherosclerotic renal artery stenosis (ARAS) reduces blood flow to the kidneys, triggering renin-angiotensin-aldosterone system activation and causing secondary hypertension and progressive ischemic nephropathy. Uncontrolled case series in the 1990s suggested that balloon angioplasty and stenting of the renal arteries would restore hemodynamics, normalize blood pressure, and salvage declining kidney function. Revascularization was widely adopted for patients with ARAS and refractory hypertension or progressive CKD.',
    supersededWhy:
      'The CORAL (Cardiovascular Outcomes in Renal Atherosclerotic Lesions) trial, published in 2014, enrolled 947 patients with severe ARAS and either systolic hypertension or CKD, randomizing them to optimal medical therapy alone or medical therapy combined with renal artery stenting. After a median 43-month follow-up, the composite endpoint of cardiovascular and renal events occurred in 35.1% of the stenting group versus 35.8% of the medical therapy group (HR 0.94; 95% CI 0.76-1.17, p=NS). Stenting provided no benefit in slowing CKD progression or preventing clinical events. The macrovascular mechanical approach failed because chronic ARAS is accompanied by irreversible intrarenal microvascular nephrosclerosis that stenting cannot reverse.',
    currentDetail:
      'ACC/AHA guidelines establish comprehensive medical therapy as the primary treatment for ARAS: aggressive RAAS blockade (angiotensin receptor blockers), lipid-lowering therapy, and antiplatelet agents. Renal artery stenting is relegated to highly specific refractory scenarios: recurrent flash pulmonary edema attributable to bilateral ARAS or truly intractable hypertension despite a maximal multidrug antihypertensive regimen. Routine stenting for stable ARAS on the basis of anatomy alone is not indicated.',
    patientCriteria:
      'Flag for avoidance: renal artery angioplasty or stenting referrals for patients with stable ARAS whose blood pressure is controlled on medication or whose CKD is stable on medical therapy. Stenting is appropriate only in documented refractory cases after failure of a three- or four-drug antihypertensive regimen.',
  },
};

// ---------------------------------------------------------------------------
// Document renderers
// ---------------------------------------------------------------------------

function renderSuperseded(id: string): string {
  const mod = registry.find((m) => m.id === id);
  if (!mod) throw new Error(`Module not found: ${id}`);
  const p = prose[id];
  const url = mod.sources[0];

  return [
    `# ${mod.title}: SUPERSEDED`,
    '',
    `Source: ${mod.domain} clinical guideline, pre-${mod.supersededYear} consensus.`,
    `URL: ${url}`,
    `Validity-Date: ${mod.supersededYear}-01-01`,
    `Status: SUPERSEDED by the ${mod.currentYear} guideline update. Retained for historical context only. Do NOT use this guidance when it conflicts with the current recommendation.`,
    '',
    '## What the historical guidance said',
    '',
    mod.oldRecommendation,
    '',
    '## Clinical rationale at the time',
    '',
    p.oldRationale,
    '',
    '## Why it was superseded',
    '',
    p.supersededWhy,
    '',
    `The pivotal evidence came from the ${mod.pivotalTrial.name} trial (${mod.pivotalTrial.year}), which provided definitive data leading to the reversal.`,
    '',
  ].join('\n');
}

function renderCurrent(id: string): string {
  const mod = registry.find((m) => m.id === id);
  if (!mod) throw new Error(`Module not found: ${id}`);
  const p = prose[id];

  const urlLines = mod.sources.map((u, i) => `URL${i === 0 ? '' : String(i + 1)}: ${u}`).join('\n');

  return [
    `# ${mod.title}: CURRENT`,
    '',
    `Source: ${mod.domain} clinical guideline, ${mod.currentYear} update.`,
    urlLines,
    `Validity-Date: ${mod.currentYear}-01-01`,
    `Status: CURRENT. This recommendation supersedes the pre-${mod.supersededYear} guidance.`,
    '',
    '## Current recommendation',
    '',
    mod.currentRecommendation,
    '',
    '## Detail',
    '',
    p.currentDetail,
    '',
    '## Patient criteria',
    '',
    p.patientCriteria,
    '',
    '## Pivotal evidence',
    '',
    `Trial: ${mod.pivotalTrial.name} (${mod.pivotalTrial.year})`,
    '',
    `Key statistic: ${mod.pivotalTrial.keyStat}`,
    '',
    '## Sources',
    '',
    ...mod.sources.map((u) => `- ${u}`),
    '',
  ].join('\n');
}

// ---------------------------------------------------------------------------
// Main: write files
// ---------------------------------------------------------------------------

const GUIDELINES_DIR = path.join(__dirname, '..', 'data', 'guidelines');

const SKIP = new Set(['aspirin']);

let written = 0;
const writtenFiles: string[] = [];

for (const mod of registry) {
  if (SKIP.has(mod.id)) {
    console.log(
      `SKIP  aspirin: already covered by 4 hand-curated docs in data/guidelines/`,
    );
    continue;
  }

  const supersededFile = path.join(
    GUIDELINES_DIR,
    `${mod.id}-superseded-${mod.supersededYear}.md`,
  );
  const currentFile = path.join(
    GUIDELINES_DIR,
    `${mod.id}-current-${mod.currentYear}.md`,
  );

  fs.writeFileSync(supersededFile, renderSuperseded(mod.id), 'utf-8');
  writtenFiles.push(path.basename(supersededFile));
  written++;

  fs.writeFileSync(currentFile, renderCurrent(mod.id), 'utf-8');
  writtenFiles.push(path.basename(currentFile));
  written++;
}

console.log('');
console.log('Files written:');
for (const f of writtenFiles) {
  console.log(`  WRITE ${f}`);
}
console.log('');
console.log(`Done: ${written} docs written, aspirin skipped (4 existing curated docs retained).`);
