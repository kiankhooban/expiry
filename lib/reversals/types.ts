export type Severity = 'critical' | 'high' | 'moderate';
export type Sex = 'male' | 'female';
export type Race = 'white' | 'african_american' | 'other';

export interface PivotalTrial { name: string; year: number; keyStat: string; }

export interface PatientConditions {
  priorMI: boolean; ischemicStroke: boolean; angina: boolean; revascularization: boolean;
  heartFailure: boolean; ckd: boolean; type2Diabetes: boolean; stableCAD: boolean;
  kneeOA: boolean; degenerativeMeniscalTear: boolean; renalArteryStenosis: boolean;
  hysterectomy: boolean; menopausal: boolean; vasomotorSymptoms: boolean;
}
export interface PatientMedications {
  aspirin: boolean; anticoagulantOrNsaid: boolean; insulinOrSulfonylurea: boolean;
  systemicHRT: boolean; class1C: boolean; betaBlockerChronic: boolean; antihypertensiveCount: number;
}
export interface PatientObservations {
  ascvdRiskPct: number; hba1c: number | null; lvef: number | null; o2sat: number | null;
  systolicBP: number | null; totalChol: number | null; hdl: number | null;
  smoker: boolean; kellgrenLawrenceGrade: number | null;
}
export interface PatientOrders {
  pendingPSAScreen: boolean; scheduledNoncardiacSurgery: boolean; betaBlockerNaive: boolean;
  electivePCIReferralStableCAD: boolean; renalStentReferral: boolean; oxygenOrderInMI: boolean;
}
export interface Patient {
  id: string; name: string; age: number; sex: Sex; race: Race;
  conditions: PatientConditions; medications: PatientMedications;
  observations: PatientObservations; orders: PatientOrders;
}
export interface Flag {
  moduleId: string; domain: string; title: string; severity: Severity; reason: string;
  pivotalTrial: PivotalTrial; supersededYear: number; currentYear: number;
  oldRecommendation: string; currentRecommendation: string; sources: string[];
}
export interface ReversalModule {
  id: string; domain: string; title: string;
  oldRecommendation: string; currentRecommendation: string;
  pivotalTrial: PivotalTrial; supersededYear: number; currentYear: number;
  sources: string[]; severity: Severity;
  applies(patient: Patient): { flagged: boolean; reason: string };
}
