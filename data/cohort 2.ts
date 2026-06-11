/**
 * data/cohort.ts
 *
 * Synthetic patient cohort for the Expiry v2 Medical Reversal Engine demo.
 *
 * SOURCE OF TRUTH: This hand-authored cohort is the authoritative data source
 * for the demo. See scripts/synthea_sidecar_v2.py for how a real Synthea CSV
 * pipeline would produce the same shape.
 *
 * Authoring rules:
 *   - All names follow the pattern "Patient 001", "Patient 002", etc.
 *   - No real PHI. All values are synthetic.
 *   - No em dashes anywhere.
 *   - Running assessCohort(patients, registry) must flag every one of the 10
 *     module ids and flag 15-30 distinct patients, with >= 2-3 multi-flagged.
 */

import type { Patient } from '@/lib/reversals/types';
import { tenYearASCVDRisk } from '@/lib/pce';

// ---------------------------------------------------------------------------
// Local PCE adapter: maps v2 Patient fields to the v1 PCE input shape.
// Only call this when totalChol, hdl, and systolicBP are non-null.
// ---------------------------------------------------------------------------
function computeAscvd(
  age: number,
  sex: Patient['sex'],
  race: Patient['race'],
  totalChol: number,
  hdl: number,
  systolicBP: number,
  smoker: boolean,
  diabetes: boolean,
  treatedHypertension: boolean,
): number {
  return tenYearASCVDRisk({
    id: '_pce_adapter',
    name: '_pce_adapter',
    age,
    sex,
    race,
    totalCholesterol: totalChol,
    hdl,
    systolicBP,
    treatedHypertension,
    smoker,
    diabetes,
    history: { priorASCVD: false, giUlcer: false, anticoagulantOrNsaid: false, thrombocytopenia: false },
    onAspirin: false,
  });
}

// ---------------------------------------------------------------------------
// make() helper: safe defaults with deep-merge overrides.
// Keeps authoring below terse; every field is present after construction
// (the guarantee lives in make() at runtime, not in DeepPartialPatient).
// ---------------------------------------------------------------------------
type DeepPartialPatient = Partial<Omit<Patient, 'conditions' | 'medications' | 'observations' | 'orders'>> & {
  conditions?: Partial<Patient['conditions']>;
  medications?: Partial<Patient['medications']>;
  observations?: Partial<Patient['observations']>;
  orders?: Partial<Patient['orders']>;
};

function make(id: string, name: string, overrides: DeepPartialPatient): Patient {
  const o = overrides;
  return {
    id,
    name,
    age: o.age ?? 50,
    sex: o.sex ?? 'male',
    race: o.race ?? 'white',
    conditions: {
      priorMI: false, ischemicStroke: false, angina: false, revascularization: false,
      heartFailure: false, ckd: false, type2Diabetes: false, stableCAD: false,
      kneeOA: false, degenerativeMeniscalTear: false, renalArteryStenosis: false,
      hysterectomy: false, menopausal: false, vasomotorSymptoms: false,
      ...o.conditions,
    },
    medications: {
      aspirin: false, anticoagulantOrNsaid: false, insulinOrSulfonylurea: false,
      systemicHRT: false, class1C: false, betaBlockerChronic: false, antihypertensiveCount: 0,
      ...o.medications,
    },
    observations: {
      ascvdRiskPct: 0, hba1c: null, lvef: null, o2sat: null,
      systolicBP: null, totalChol: null, hdl: null,
      smoker: false, kellgrenLawrenceGrade: null,
      ...o.observations,
    },
    orders: {
      pendingPSAScreen: false, scheduledNoncardiacSurgery: false, betaBlockerNaive: false,
      electivePCIReferralStableCAD: false, renalStentReferral: false, oxygenOrderInMI: false,
      ...o.orders,
    },
  };
}

// ---------------------------------------------------------------------------
// GROUP 1: ASPIRIN (age >= 60, aspirin = true, no secondary prevention)
// Criteria: !priorMI && !ischemicStroke && !angina && !revascularization
// ---------------------------------------------------------------------------

// asp-001: 67yo male, primary prevention, on aspirin. Lipid panel for PCE.
const _asp001_rsk = computeAscvd(67, 'male', 'white', 205, 52, 125, false, false, false);
const asp001 = make('asp-001', 'Patient 001', {
  age: 67, sex: 'male', race: 'white',
  medications: { aspirin: true },
  observations: {
    ascvdRiskPct: _asp001_rsk,
    totalChol: 205, hdl: 52, systolicBP: 125, smoker: false,
  },
});

// asp-002: 72yo female, primary prevention, on aspirin.
const _asp002_rsk = computeAscvd(72, 'female', 'white', 218, 58, 132, false, false, true);
const asp002 = make('asp-002', 'Patient 002', {
  age: 72, sex: 'female', race: 'white',
  medications: { aspirin: true, antihypertensiveCount: 1 },
  observations: {
    ascvdRiskPct: _asp002_rsk,
    totalChol: 218, hdl: 58, systolicBP: 132, smoker: false,
  },
});

// asp-003: 61yo male, smoker, primary prevention, on aspirin. (multi-flag candidate: also trips class1c)
const _asp003_rsk = computeAscvd(61, 'male', 'white', 230, 42, 148, true, false, false);
const asp003 = make('asp-003', 'Patient 003', {
  age: 61, sex: 'male', race: 'white',
  medications: { aspirin: true, class1C: true },
  conditions: { stableCAD: true },
  observations: {
    ascvdRiskPct: _asp003_rsk,
    totalChol: 230, hdl: 42, systolicBP: 148, smoker: true,
  },
});

// ---------------------------------------------------------------------------
// GROUP 2: HRT (systemicHRT = true, menopausal = true, vasomotorSymptoms = false)
// ---------------------------------------------------------------------------

// hrt-001: 60yo female, asymptomatic menopause, on HRT for "cardioprotection".
const hrt001 = make('hrt-001', 'Patient 004', {
  age: 60, sex: 'female', race: 'white',
  medications: { systemicHRT: true },
  conditions: { menopausal: true, vasomotorSymptoms: false },
  observations: { ascvdRiskPct: 4.2 },
});

// hrt-002: 58yo female, asymptomatic menopause, on HRT. Multi-flag: also trips perioBeta.
const hrt002 = make('hrt-002', 'Patient 005', {
  age: 58, sex: 'female', race: 'white',
  medications: { systemicHRT: true },
  conditions: { menopausal: true, vasomotorSymptoms: false },
  observations: { ascvdRiskPct: 3.1 },
  orders: { scheduledNoncardiacSurgery: true, betaBlockerNaive: true },
});

// ---------------------------------------------------------------------------
// GROUP 3: GLUCOSE (type2Diabetes, age >= 65, insulinOrSulfonylurea, hba1c < 7.0)
// ---------------------------------------------------------------------------

// glc-001: 68yo male, T2DM, on sulfonylurea, HbA1c 6.4 (over-controlled).
const glc001 = make('glc-001', 'Patient 006', {
  age: 68, sex: 'male', race: 'african_american',
  conditions: { type2Diabetes: true },
  medications: { insulinOrSulfonylurea: true },
  observations: { ascvdRiskPct: 11.2, hba1c: 6.4 },
});

// glc-002: 74yo female, T2DM, on insulin, HbA1c 6.8 (over-controlled).
const glc002 = make('glc-002', 'Patient 007', {
  age: 74, sex: 'female', race: 'white',
  conditions: { type2Diabetes: true },
  medications: { insulinOrSulfonylurea: true },
  observations: { ascvdRiskPct: 7.9, hba1c: 6.8 },
});

// glc-003: 71yo male, T2DM, insulin, HbA1c 5.9. Multi-flag: also trips psa.
const glc003 = make('glc-003', 'Patient 008', {
  age: 71, sex: 'male', race: 'white',
  conditions: { type2Diabetes: true },
  medications: { insulinOrSulfonylurea: true },
  observations: { ascvdRiskPct: 9.3, hba1c: 5.9 },
  orders: { pendingPSAScreen: true },
});

// ---------------------------------------------------------------------------
// GROUP 4: PSA (sex = 'male', age >= 70, pendingPSAScreen = true)
// ---------------------------------------------------------------------------

// psa-001: 76yo male, routine PSA ordered.
const psa001 = make('psa-001', 'Patient 009', {
  age: 76, sex: 'male', race: 'white',
  observations: { ascvdRiskPct: 5.8 },
  orders: { pendingPSAScreen: true },
});

// psa-002: 70yo African American male, routine PSA ordered.
const psa002 = make('psa-002', 'Patient 010', {
  age: 70, sex: 'male', race: 'african_american',
  observations: { ascvdRiskPct: 8.1 },
  orders: { pendingPSAScreen: true },
});

// ---------------------------------------------------------------------------
// GROUP 5: CLASS1C (class1C = true AND (priorMI OR stableCAD OR lvef < 40))
// ---------------------------------------------------------------------------

// c1c-001: 62yo male, priorMI, on flecainide for PVC suppression.
const _c1c001_rsk = computeAscvd(62, 'male', 'white', 198, 44, 138, false, false, true);
const c1c001 = make('c1c-001', 'Patient 011', {
  age: 62, sex: 'male', race: 'white',
  conditions: { priorMI: true },
  medications: { class1C: true, antihypertensiveCount: 1 },
  observations: {
    ascvdRiskPct: _c1c001_rsk,
    totalChol: 198, hdl: 44, systolicBP: 138, smoker: false,
    lvef: 45,
  },
});

// c1c-002: 55yo female, stableCAD, on flecainide.
const _c1c002_rsk = computeAscvd(55, 'female', 'white', 222, 48, 142, false, false, false);
const c1c002 = make('c1c-002', 'Patient 012', {
  age: 55, sex: 'female', race: 'white',
  conditions: { stableCAD: true },
  medications: { class1C: true },
  observations: {
    ascvdRiskPct: _c1c002_rsk,
    totalChol: 222, hdl: 48, systolicBP: 142, smoker: false,
    lvef: 50,
  },
});

// c1c-003: 59yo male, lvef 35 (reduced EF), on class 1C. Multi-flag: also trips pci.
const _c1c003_rsk = computeAscvd(59, 'male', 'white', 212, 38, 155, false, true, true);
const c1c003 = make('c1c-003', 'Patient 013', {
  age: 59, sex: 'male', race: 'white',
  conditions: { stableCAD: true, type2Diabetes: true },
  medications: { class1C: true, antihypertensiveCount: 2 },
  observations: {
    ascvdRiskPct: _c1c003_rsk,
    totalChol: 212, hdl: 38, systolicBP: 155, smoker: false,
    lvef: 35,
  },
  orders: { electivePCIReferralStableCAD: true },
});

// ---------------------------------------------------------------------------
// GROUP 6: PCI (stableCAD = true, electivePCIReferralStableCAD = true)
// ---------------------------------------------------------------------------

// pci-001: 58yo male, stable angina managed medically, PCI referral ordered.
const _pci001_rsk = computeAscvd(58, 'male', 'white', 202, 45, 135, false, false, true);
const pci001 = make('pci-001', 'Patient 014', {
  age: 58, sex: 'male', race: 'white',
  conditions: { stableCAD: true },
  medications: { antihypertensiveCount: 1 },
  observations: {
    ascvdRiskPct: _pci001_rsk,
    totalChol: 202, hdl: 45, systolicBP: 135, smoker: false,
    lvef: 55,
  },
  orders: { electivePCIReferralStableCAD: true },
});

// pci-002: 66yo female, stable CAD, elective PCI referral.
const _pci002_rsk = computeAscvd(66, 'female', 'white', 208, 51, 128, false, false, true);
const pci002 = make('pci-002', 'Patient 015', {
  age: 66, sex: 'female', race: 'white',
  conditions: { stableCAD: true },
  medications: { antihypertensiveCount: 1 },
  observations: {
    ascvdRiskPct: _pci002_rsk,
    totalChol: 208, hdl: 51, systolicBP: 128, smoker: false,
    lvef: 58,
  },
  orders: { electivePCIReferralStableCAD: true },
});

// ---------------------------------------------------------------------------
// GROUP 7: OXYGEN (oxygenOrderInMI = true, o2sat != null AND >= 90)
// ---------------------------------------------------------------------------

// oxy-001: 63yo male, acute MI presentation, O2 sat 96%, oxygen ordered.
const oxy001 = make('oxy-001', 'Patient 016', {
  age: 63, sex: 'male', race: 'white',
  observations: { ascvdRiskPct: 14.3, o2sat: 96 },
  orders: { oxygenOrderInMI: true },
});

// oxy-002: 70yo female, MI workup, O2 sat 94% (normoxemic), oxygen ordered.
const oxy002 = make('oxy-002', 'Patient 017', {
  age: 70, sex: 'female', race: 'white',
  observations: { ascvdRiskPct: 8.7, o2sat: 94 },
  orders: { oxygenOrderInMI: true },
});

// oxy-003: 55yo male, MI, O2 sat 91%, oxygen ordered. Multi-flag: also trips perioBeta.
const oxy003 = make('oxy-003', 'Patient 018', {
  age: 55, sex: 'male', race: 'white',
  observations: { ascvdRiskPct: 9.5, o2sat: 91 },
  orders: { oxygenOrderInMI: true, scheduledNoncardiacSurgery: true, betaBlockerNaive: true },
});

// ---------------------------------------------------------------------------
// GROUP 8: PERIOBETA (scheduledNoncardiacSurgery = true, betaBlockerNaive = true,
//                      betaBlockerChronic = false)
// ---------------------------------------------------------------------------

// pbb-001: 52yo male, hip replacement scheduled, no prior beta-blocker.
const pbb001 = make('pbb-001', 'Patient 019', {
  age: 52, sex: 'male', race: 'white',
  observations: { ascvdRiskPct: 3.8 },
  orders: { scheduledNoncardiacSurgery: true, betaBlockerNaive: true },
});

// pbb-002: 61yo female, cholecystectomy scheduled, beta-blocker naive.
const pbb002 = make('pbb-002', 'Patient 020', {
  age: 61, sex: 'female', race: 'white',
  observations: { ascvdRiskPct: 5.1 },
  orders: { scheduledNoncardiacSurgery: true, betaBlockerNaive: true },
});

// ---------------------------------------------------------------------------
// GROUP 9: ARTHROSCOPY (kneeOA = true, degenerativeMeniscalTear = true,
//                        age > 50, kellgrenLawrenceGrade != null AND >= 2)
// ---------------------------------------------------------------------------

// arth-001: 58yo male, knee OA, degenerative meniscal tear, KL grade 2.
const arth001 = make('arth-001', 'Patient 021', {
  age: 58, sex: 'male', race: 'white',
  conditions: { kneeOA: true, degenerativeMeniscalTear: true },
  observations: { ascvdRiskPct: 4.2, kellgrenLawrenceGrade: 2 },
});

// arth-002: 65yo female, knee OA, degenerative tear, KL grade 3.
const arth002 = make('arth-002', 'Patient 022', {
  age: 65, sex: 'female', race: 'white',
  conditions: { kneeOA: true, degenerativeMeniscalTear: true },
  observations: { ascvdRiskPct: 3.5, kellgrenLawrenceGrade: 3 },
});

// arth-003: 72yo male, severe OA (KL 4), degenerative tear. Multi-flag: also trips aspirin.
const arth003 = make('arth-003', 'Patient 023', {
  age: 72, sex: 'male', race: 'white',
  conditions: { kneeOA: true, degenerativeMeniscalTear: true },
  medications: { aspirin: true },
  observations: { ascvdRiskPct: 6.8, kellgrenLawrenceGrade: 4 },
});

// ---------------------------------------------------------------------------
// GROUP 10: RENAL STENT (renalArteryStenosis = true, renalStentReferral = true)
// ---------------------------------------------------------------------------

// ren-001: 64yo male, ARAS with refractory hypertension, stent referral placed.
const _ren001_rsk = computeAscvd(64, 'male', 'white', 210, 41, 158, false, false, true);
const ren001 = make('ren-001', 'Patient 024', {
  age: 64, sex: 'male', race: 'white',
  conditions: { renalArteryStenosis: true },
  medications: { antihypertensiveCount: 2 },
  observations: {
    ascvdRiskPct: _ren001_rsk,
    totalChol: 210, hdl: 41, systolicBP: 158, smoker: false,
  },
  orders: { renalStentReferral: true },
});

// ren-002: 70yo female, ARAS, stent referral. Multi-flag: also trips hrt.
const ren002 = make('ren-002', 'Patient 025', {
  age: 70, sex: 'female', race: 'white',
  conditions: { renalArteryStenosis: true, menopausal: true, vasomotorSymptoms: false },
  medications: { systemicHRT: true },
  observations: { ascvdRiskPct: 5.6 },
  orders: { renalStentReferral: true },
});

// ---------------------------------------------------------------------------
// GROUP 11: CLEAN PATIENTS (trip no modules; correctly-managed or low-risk)
// ---------------------------------------------------------------------------

// clean-001: 45yo male, healthy, no medications, no relevant orders.
const clean001 = make('clean-001', 'Patient 026', {
  age: 45, sex: 'male', race: 'white',
  observations: { ascvdRiskPct: 2.1 },
});

// clean-002: 38yo female, healthy, no risk factors.
const clean002 = make('clean-002', 'Patient 027', {
  age: 38, sex: 'female', race: 'white',
  observations: { ascvdRiskPct: 0.9 },
});

// clean-003: 55yo male, priorMI (secondary prevention) on aspirin. NOT flagged:
// aspirin criteria requires !secondary (priorMI disqualifies the aspirin flag).
const _c003_rsk = computeAscvd(55, 'male', 'white', 190, 48, 125, false, false, true);
const clean003 = make('clean-003', 'Patient 028', {
  age: 55, sex: 'male', race: 'white',
  conditions: { priorMI: true },
  medications: { aspirin: true, antihypertensiveCount: 1 },
  observations: {
    ascvdRiskPct: _c003_rsk,
    totalChol: 190, hdl: 48, systolicBP: 125, smoker: false,
  },
});

// clean-004: 68yo female, menopausal WITH vasomotorSymptoms on HRT. NOT flagged:
// vasomotorSymptoms = true excludes the hrt module (symptom-driven HRT is appropriate).
const clean004 = make('clean-004', 'Patient 029', {
  age: 68, sex: 'female', race: 'white',
  conditions: { menopausal: true, vasomotorSymptoms: true },
  medications: { systemicHRT: true },
  observations: { ascvdRiskPct: 4.8 },
});

// clean-005: 72yo male, T2DM, on insulin, HbA1c 7.5 (appropriately relaxed). NOT flagged:
// hba1c >= 7.0 so glucose module does not fire.
const clean005 = make('clean-005', 'Patient 030', {
  age: 72, sex: 'male', race: 'white',
  conditions: { type2Diabetes: true },
  medications: { insulinOrSulfonylurea: true },
  observations: { ascvdRiskPct: 8.4, hba1c: 7.5 },
});

// clean-006: 80yo male, no PSA order. NOT flagged: pendingPSAScreen = false.
const clean006 = make('clean-006', 'Patient 031', {
  age: 80, sex: 'male', race: 'white',
  observations: { ascvdRiskPct: 7.2 },
});

// clean-007: 60yo male, stableCAD, no PCI referral. NOT flagged.
const _c007_rsk = computeAscvd(60, 'male', 'white', 195, 50, 130, false, false, true);
const clean007 = make('clean-007', 'Patient 032', {
  age: 60, sex: 'male', race: 'white',
  conditions: { stableCAD: true },
  medications: { antihypertensiveCount: 1 },
  observations: {
    ascvdRiskPct: _c007_rsk,
    totalChol: 195, hdl: 50, systolicBP: 130, smoker: false,
    lvef: 60,
  },
});

// clean-008: 50yo female, stableCAD, on class 1C. NOT flagged:
// class1c requires structural disease; stableCAD is a trigger so we clear it
// here and give benign paroxysmal AF (no structural disease marker).
const clean008 = make('clean-008', 'Patient 033', {
  age: 50, sex: 'female', race: 'white',
  medications: { class1C: true },
  observations: { ascvdRiskPct: 2.2, lvef: 62 },
  // No priorMI, no stableCAD, no lvef < 40 -- class1c does not fire.
});

// clean-009: 55yo male, scheduled noncardiac surgery, on chronic beta-blocker.
// NOT flagged: betaBlockerChronic = true prevents perioBeta from firing.
const clean009 = make('clean-009', 'Patient 034', {
  age: 55, sex: 'male', race: 'white',
  medications: { betaBlockerChronic: true },
  observations: { ascvdRiskPct: 4.1 },
  orders: { scheduledNoncardiacSurgery: true, betaBlockerNaive: false },
});

// clean-010: 58yo female, knee OA but NO degenerative meniscal tear. NOT flagged.
const clean010 = make('clean-010', 'Patient 035', {
  age: 58, sex: 'female', race: 'white',
  conditions: { kneeOA: true, degenerativeMeniscalTear: false },
  observations: { ascvdRiskPct: 3.3, kellgrenLawrenceGrade: 2 },
});

// clean-011: 62yo male, ARAS, no stent referral. NOT flagged.
const clean011 = make('clean-011', 'Patient 036', {
  age: 62, sex: 'male', race: 'white',
  conditions: { renalArteryStenosis: true },
  medications: { antihypertensiveCount: 3 },
  observations: { ascvdRiskPct: 6.7 },
});

// clean-012: 35yo male, entirely healthy baseline.
const clean012 = make('clean-012', 'Patient 037', {
  age: 35, sex: 'male', race: 'white',
  observations: { ascvdRiskPct: 0.8 },
});

// clean-013: 44yo female, healthy, non-smoker.
const clean013 = make('clean-013', 'Patient 038', {
  age: 44, sex: 'female', race: 'african_american',
  observations: { ascvdRiskPct: 1.4 },
});

// clean-014: 48yo male, mild hypertension, no relevant flags.
const _c014_rsk = computeAscvd(48, 'male', 'white', 200, 45, 138, false, false, true);
const clean014 = make('clean-014', 'Patient 039', {
  age: 48, sex: 'male', race: 'white',
  medications: { antihypertensiveCount: 1 },
  observations: {
    ascvdRiskPct: _c014_rsk,
    totalChol: 200, hdl: 45, systolicBP: 138, smoker: false,
  },
});

// clean-015: 66yo female, CKD, no reversal orders.
const clean015 = make('clean-015', 'Patient 040', {
  age: 66, sex: 'female', race: 'african_american',
  conditions: { ckd: true },
  observations: { ascvdRiskPct: 9.1 },
});

// clean-016: 53yo male, revascularization history, on aspirin. NOT flagged:
// revascularization = secondary prevention so aspirin module skips.
const _c016_rsk = computeAscvd(53, 'male', 'african_american', 195, 43, 140, false, false, true);
const clean016 = make('clean-016', 'Patient 041', {
  age: 53, sex: 'male', race: 'african_american',
  conditions: { revascularization: true },
  medications: { aspirin: true, antihypertensiveCount: 1 },
  observations: {
    ascvdRiskPct: _c016_rsk,
    totalChol: 195, hdl: 43, systolicBP: 140, smoker: false,
  },
});

// clean-017: 49yo male, MI recently, O2 sat 88% (hypoxemic), oxygen ordered. NOT flagged:
// o2sat < 90 so oxygen module does not fire (oxygen IS indicated here).
const clean017 = make('clean-017', 'Patient 042', {
  age: 49, sex: 'male', race: 'white',
  observations: { ascvdRiskPct: 7.3, o2sat: 88 },
  orders: { oxygenOrderInMI: true },
});

// clean-018: 41yo female, healthy, non-smoker.
const clean018 = make('clean-018', 'Patient 043', {
  age: 41, sex: 'female', race: 'white',
  observations: { ascvdRiskPct: 0.7 },
});

// clean-019: 57yo male, T2DM, no insulin/sulfonylurea. NOT flagged:
// glucose module requires insulinOrSulfonylurea = true.
const clean019 = make('clean-019', 'Patient 044', {
  age: 57, sex: 'male', race: 'white',
  conditions: { type2Diabetes: true },
  observations: { ascvdRiskPct: 5.6, hba1c: 6.8 },
});

// clean-020: 69yo male, T2DM, on insulin, HbA1c 8.2 (relaxed). NOT flagged:
// hba1c >= 7.0 so glucose module does not fire.
const clean020 = make('clean-020', 'Patient 045', {
  age: 69, sex: 'male', race: 'white',
  conditions: { type2Diabetes: true },
  medications: { insulinOrSulfonylurea: true },
  observations: { ascvdRiskPct: 9.6, hba1c: 8.2 },
});

// clean-021: 59yo female, healthy, no orders.
const clean021 = make('clean-021', 'Patient 046', {
  age: 59, sex: 'female', race: 'white',
  observations: { ascvdRiskPct: 2.8 },
});

// clean-022: 52yo female, menopausal with vasomotorSymptoms, NOT on HRT.
const clean022 = make('clean-022', 'Patient 047', {
  age: 52, sex: 'female', race: 'white',
  conditions: { menopausal: true, vasomotorSymptoms: true },
  observations: { ascvdRiskPct: 1.9 },
});

// clean-023: 48yo male, knee OA and degenerative tear but age <= 50. NOT flagged:
// arthroscopy requires age > 50.
const clean023 = make('clean-023', 'Patient 048', {
  age: 48, sex: 'male', race: 'white',
  conditions: { kneeOA: true, degenerativeMeniscalTear: true },
  observations: { ascvdRiskPct: 3.0, kellgrenLawrenceGrade: 2 },
});

// clean-024: 64yo female, CKD + heart failure, no adverse orders.
const clean024 = make('clean-024', 'Patient 049', {
  age: 64, sex: 'female', race: 'african_american',
  conditions: { ckd: true, heartFailure: true },
  observations: { ascvdRiskPct: 12.0 },
});

// clean-025: 39yo male, healthy.
const clean025 = make('clean-025', 'Patient 050', {
  age: 39, sex: 'male', race: 'white',
  observations: { ascvdRiskPct: 1.1 },
});

// clean-026: 67yo male, priorMI, no class1C, well-managed. NOT flagged.
const _c026_rsk = computeAscvd(67, 'male', 'white', 188, 52, 122, false, false, true);
const clean026 = make('clean-026', 'Patient 051', {
  age: 67, sex: 'male', race: 'white',
  conditions: { priorMI: true },
  medications: { antihypertensiveCount: 1 },
  observations: {
    ascvdRiskPct: _c026_rsk,
    totalChol: 188, hdl: 52, systolicBP: 122, smoker: false,
    lvef: 52,
  },
});

// clean-027: 50yo male, age not > 50 for arthroscopy AND no meniscal tear.
const clean027 = make('clean-027', 'Patient 052', {
  age: 50, sex: 'male', race: 'white',
  conditions: { kneeOA: true },
  observations: { ascvdRiskPct: 2.6, kellgrenLawrenceGrade: 1 },
});

// clean-028: 46yo female, scheduled for noncardiac surgery, on chronic beta-blocker.
// NOT flagged: betaBlockerChronic = true blocks perioBeta.
const clean028 = make('clean-028', 'Patient 053', {
  age: 46, sex: 'female', race: 'white',
  medications: { betaBlockerChronic: true },
  observations: { ascvdRiskPct: 1.5 },
  orders: { scheduledNoncardiacSurgery: true, betaBlockerNaive: false },
});

// clean-029: 77yo male, no PSA order, CKD.
const clean029 = make('clean-029', 'Patient 054', {
  age: 77, sex: 'male', race: 'white',
  conditions: { ckd: true },
  observations: { ascvdRiskPct: 6.3 },
});

// clean-030: 60yo female, stableCAD, no PCI referral (on OMT, well managed).
const _c030_rsk = computeAscvd(60, 'female', 'white', 198, 54, 128, false, false, true);
const clean030 = make('clean-030', 'Patient 055', {
  age: 60, sex: 'female', race: 'white',
  conditions: { stableCAD: true },
  medications: { antihypertensiveCount: 1 },
  observations: {
    ascvdRiskPct: _c030_rsk,
    totalChol: 198, hdl: 54, systolicBP: 128, smoker: false,
    lvef: 62,
  },
});

// clean-031: 58yo male, ARAS, no stent referral.
const clean031 = make('clean-031', 'Patient 056', {
  age: 58, sex: 'male', race: 'white',
  conditions: { renalArteryStenosis: true },
  medications: { antihypertensiveCount: 2 },
  observations: { ascvdRiskPct: 5.9 },
});

// clean-032: 33yo female, healthy baseline.
const clean032 = make('clean-032', 'Patient 057', {
  age: 33, sex: 'female', race: 'white',
  observations: { ascvdRiskPct: 0.5 },
});

// clean-033: 54yo male, healthy, non-smoker.
const clean033 = make('clean-033', 'Patient 058', {
  age: 54, sex: 'male', race: 'african_american',
  observations: { ascvdRiskPct: 3.7 },
});

// clean-034: 47yo female, healthy.
const clean034 = make('clean-034', 'Patient 059', {
  age: 47, sex: 'female', race: 'white',
  observations: { ascvdRiskPct: 1.2 },
});

// clean-035: 63yo male, MI with O2 sat 87% (hypoxemic) -- oxygen IS indicated. NOT flagged.
const clean035 = make('clean-035', 'Patient 060', {
  age: 63, sex: 'male', race: 'white',
  observations: { ascvdRiskPct: 8.9, o2sat: 87 },
  orders: { oxygenOrderInMI: true },
});

// ---------------------------------------------------------------------------
// EXPORT
// ---------------------------------------------------------------------------

export const patients: Patient[] = [
  // aspirin group
  asp001, asp002, asp003,
  // hrt group
  hrt001, hrt002,
  // glucose group
  glc001, glc002, glc003,
  // psa group
  psa001, psa002,
  // class1c group
  c1c001, c1c002, c1c003,
  // pci group
  pci001, pci002,
  // oxygen group
  oxy001, oxy002, oxy003,
  // perioBeta group
  pbb001, pbb002,
  // arthroscopy group
  arth001, arth002, arth003,
  // renalStent group
  ren001, ren002,
  // clean (unflagged) patients
  clean001, clean002, clean003, clean004, clean005,
  clean006, clean007, clean008, clean009, clean010,
  clean011, clean012, clean013, clean014, clean015,
  clean016, clean017, clean018, clean019, clean020,
  clean021, clean022, clean023, clean024, clean025,
  clean026, clean027, clean028, clean029, clean030,
  clean031, clean032, clean033, clean034, clean035,
];
