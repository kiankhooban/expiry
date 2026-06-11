export type Sex = 'male' | 'female';
export type Race = 'white' | 'african_american' | 'other';

export interface Patient {
  id: string;
  name: string;            // synthetic display name, e.g. "Patient A"
  age: number;
  sex: Sex;
  race: Race;
  systolicBP: number;      // mmHg
  treatedHypertension: boolean;
  totalCholesterol: number; // mg/dL
  hdl: number;              // mg/dL
  smoker: boolean;
  diabetes: boolean;
  history: {
    priorASCVD: boolean;          // MI, ischemic stroke, angina, revascularization
    giUlcer: boolean;
    anticoagulantOrNsaid: boolean;
    thrombocytopenia: boolean;
  };
  onAspirin: boolean;
}

export type Recommendation = 'consider' | 'do_not_initiate' | 'continue' | 'discontinue';
export type Grade = 'C' | 'D' | 'NA';

export interface Citation { source: string; year: number; url: string; quote: string; }
export interface TraceStep { label: string; detail: string; }

export interface Verdict {
  recommendation: Recommendation;
  grade: Grade;
  riskPct: number;          // 10-yr ASCVD %
  headline: string;         // one-line verdict for UI
  rationale: string;
  citations: Citation[];
  trace: TraceStep[];
  flagOutdated: boolean;    // currently on aspirin but should discontinue
}
