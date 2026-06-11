import type { Patient, TraceStep } from './types';

export function isMock(): boolean {
  return (
    process.env.MOCK === 'true' ||
    !process.env.AZURE_SEARCH_API_KEY ||
    !process.env.AZURE_SEARCH_ENDPOINT
  );
}

export function buildFoundryQuery(patient: Patient, riskPct: number): string {
  const bleedingFactors: string[] = [];
  if (patient.history.giUlcer) bleedingFactors.push('GI ulcer');
  if (patient.history.anticoagulantOrNsaid) bleedingFactors.push('anticoagulant/NSAID use');
  if (patient.history.thrombocytopenia) bleedingFactors.push('thrombocytopenia');
  const bleedingList = bleedingFactors.length > 0 ? bleedingFactors.join(', ') : 'none';

  const ascvdPhrase = patient.history.priorASCVD
    ? 'with established ASCVD (prior MI/stroke/angina/revascularization)'
    : 'no prior cardiovascular disease';

  const aspirinPhrase = patient.onAspirin ? 'currently taking' : 'not taking';

  return (
    `Patient: ${patient.age}-year-old ${patient.sex}, ${ascvdPhrase}, ` +
    `10-year ASCVD risk ${riskPct}%, ${aspirinPhrase} low-dose aspirin, ` +
    `bleeding-risk factors: ${bleedingList}. ` +
    `Should this patient initiate, continue, or discontinue low-dose aspirin for primary prevention? ` +
    `Cite the applicable USPSTF guidance and state whether the 2016 and 2022 recommendations differ.`
  );
}

export async function foundryRetrieve(
  query: string
): Promise<{ answerText: string; activity: unknown[]; references: unknown[] }> {
  const endpoint = process.env.AZURE_SEARCH_ENDPOINT ?? '';
  const kb = process.env.AZURE_SEARCH_KNOWLEDGE_BASE ?? '';
  const apiKey = process.env.AZURE_SEARCH_API_KEY ?? '';
  const apiVersion = process.env.AZURE_SEARCH_API_VERSION ?? '2026-05-01-preview';

  const url = `${endpoint}/knowledgebases/${kb}/retrieve?api-version=${apiVersion}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages: [{ role: 'user', content: [{ type: 'text', text: query }] }],
      includeActivity: true,
    }),
  });

  if (!res.ok) {
    throw new Error(`Foundry IQ retrieve failed: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();
  const answerText: string = json?.response?.[0]?.content?.[0]?.text ?? '';
  const activity: unknown[] = Array.isArray(json?.activity) ? json.activity : [];
  const references: unknown[] = Array.isArray(json?.references) ? json.references : [];

  return { answerText, activity, references };
}

export function mapActivityToTrace(activity: unknown[]): TraceStep[] {
  if (!Array.isArray(activity) || activity.length === 0) {
    return [{ label: 'Retrieval step', detail: 'Foundry IQ retrieval completed.' }];
  }

  return activity.map((entry) => {
    const e = entry as Record<string, unknown>;
    const type = typeof e?.type === 'string' ? e.type : '';

    let label: string;
    if (/queryPlanning|modelQueryPlanning/i.test(type)) {
      label = 'Query planning';
    } else if (/searchIndex|azureSearch|^file$|knowledgeSource/i.test(type)) {
      label = 'Searching guidelines';
    } else if (/semanticReranker/i.test(type)) {
      label = 'Ranking relevance';
    } else if (/answerSynthesis|modelAnswerSynthesis/i.test(type)) {
      label = 'Synthesizing grounded answer';
    } else if (/agenticReasoning/i.test(type)) {
      label = 'Agentic reasoning';
    } else if (type) {
      // Humanize camelCase type names as fallback
      label = type.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()).trim();
    } else {
      label = 'Retrieval step';
    }

    let detail = 'Foundry IQ activity step.';
    if (typeof e?.elapsedMs === 'number') {
      detail = `Completed in ${e.elapsedMs}ms.`;
    } else if (typeof e?.count === 'number') {
      detail = `${e.count} item(s) processed.`;
    }

    return { label, detail };
  });
}

