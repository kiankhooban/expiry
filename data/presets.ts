import type { Patient } from '@/lib/reversals/types';
import { patients } from '@/data/cohort';

export function blankPatient(): Patient {
  return {
    id: 'lab-patient',
    name: 'New patient',
    age: 50,
    sex: 'male',
    race: 'white',
    conditions: {
      priorMI: false, ischemicStroke: false, angina: false, revascularization: false,
      heartFailure: false, ckd: false, type2Diabetes: false, stableCAD: false,
      kneeOA: false, degenerativeMeniscalTear: false, renalArteryStenosis: false,
      hysterectomy: false, menopausal: false, vasomotorSymptoms: false,
    },
    medications: {
      aspirin: false, anticoagulantOrNsaid: false, insulinOrSulfonylurea: false,
      systemicHRT: false, class1C: false, betaBlockerChronic: false, antihypertensiveCount: 0,
    },
    observations: {
      ascvdRiskPct: 0, hba1c: null, lvef: null, o2sat: null,
      systolicBP: null, totalChol: null, hdl: null, smoker: false, kellgrenLawrenceGrade: null,
    },
    orders: {
      pendingPSAScreen: false, scheduledNoncardiacSurgery: false, betaBlockerNaive: false,
      electivePCIReferralStableCAD: false, renalStentReferral: false, oxygenOrderInMI: false,
    },
  };
}

function fromCohort(id: string, label: string): Patient {
  const found = patients.find((p) => p.id === id);
  if (!found) throw new Error(`presets: cohort patient '${id}' not found`);
  return { ...structuredClone(found), id: 'lab-patient', name: label };
}

export interface Preset {
  key: string;
  label: string;
  build: () => Patient;
}

// IDs verified against data/cohort.ts:
//   asp-003: 61yo male, aspirin + class1C + stableCAD (multi-flagged)
//   glc-003: 71yo male, T2DM + insulin + HbA1c 5.9 (glucose + PSA multi-flag)
//   clean-001: 45yo male, healthy, no medications (trips no modules)
export const PRESETS: Preset[] = [
  { key: 'blank', label: 'New blank patient', build: blankPatient },
  { key: 'asp-003', label: 'Aspirin reversal example', build: () => fromCohort('asp-003', 'Aspirin example') },
  { key: 'glc-003', label: 'Glucose reversal example', build: () => fromCohort('glc-003', 'Glucose example') },
  { key: 'clean-001', label: 'Low-risk patient', build: () => fromCohort('clean-001', 'Low-risk example') },
];
