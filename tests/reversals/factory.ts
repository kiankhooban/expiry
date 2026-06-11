import type { Patient, PatientConditions, PatientMedications, PatientObservations, PatientOrders } from '@/lib/reversals/types';

const defaultConditions: PatientConditions = {
  priorMI: false, ischemicStroke: false, angina: false, revascularization: false,
  heartFailure: false, ckd: false, type2Diabetes: false, stableCAD: false,
  kneeOA: false, degenerativeMeniscalTear: false, renalArteryStenosis: false,
  hysterectomy: false, menopausal: false, vasomotorSymptoms: false,
};
const defaultMedications: PatientMedications = {
  aspirin: false, anticoagulantOrNsaid: false, insulinOrSulfonylurea: false,
  systemicHRT: false, class1C: false, betaBlockerChronic: false, antihypertensiveCount: 0,
};
const defaultObservations: PatientObservations = {
  ascvdRiskPct: 5, hba1c: null, lvef: null, o2sat: null,
  systolicBP: null, totalChol: null, hdl: null,
  smoker: false, kellgrenLawrenceGrade: null,
};
const defaultOrders: PatientOrders = {
  pendingPSAScreen: false, scheduledNoncardiacSurgery: false, betaBlockerNaive: false,
  electivePCIReferralStableCAD: false, renalStentReferral: false, oxygenOrderInMI: false,
};

interface PatientOverrides {
  id?: string; name?: string; age?: number; sex?: Patient['sex']; race?: Patient['race'];
  conditions?: Partial<PatientConditions>;
  medications?: Partial<PatientMedications>;
  observations?: Partial<PatientObservations>;
  orders?: Partial<PatientOrders>;
}

export function mkPatient(overrides: PatientOverrides = {}): Patient {
  return {
    id: overrides.id ?? 'test',
    name: overrides.name ?? 'Test Patient',
    age: overrides.age ?? 50,
    sex: overrides.sex ?? 'male',
    race: overrides.race ?? 'white',
    conditions: { ...defaultConditions, ...overrides.conditions },
    medications: { ...defaultMedications, ...overrides.medications },
    observations: { ...defaultObservations, ...overrides.observations },
    orders: { ...defaultOrders, ...overrides.orders },
  };
}
