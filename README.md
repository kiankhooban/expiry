# Expiry

Expiry is a medical reversal radar. It flags treatments that clinical guidelines once recommended but later reversed after a pivotal trial, so a clinician reviewing a patient does not act on outdated standard-of-care.

## How it works

The pipeline has four stages:

1. **Guidelines.** Superseded and current guideline documents live in a Microsoft Foundry IQ knowledge base.
2. **Radar.** A discovery step surfaces the reversal for each module: the old recommendation, the current one, and the pivotal trial that flipped it.
3. **Deterministic flagging.** A pure, tested rules engine (`assessPatient` / `assessCohort`) decides whether each reversal applies to a given patient. Flagging makes no LLM or network calls: it is deterministic and free, a property locked in place by a cost-guard test. This is what runs across an entire cohort, so the expensive work never happens at scale.
4. **Grounded explanation.** This is where the LLM works. On demand, for a single flag a clinician chooses to inspect, one Foundry IQ retrieval produces a cited, patient-specific rationale grounded in the guideline documents. If Foundry is unavailable, the app degrades gracefully to the deterministic rationale.

The design principle is LLM at the edges, deterministic in the core: the safety-critical "does this reversal apply" decision stays reproducible and auditable, while the LLM is reserved for the one place it adds the most value, explaining a flag with citations.

Ten reversal modules ship today across cardiology, endocrinology, oncology, and other domains.

```mermaid
flowchart LR
    G["Guideline KB<br/>(Foundry IQ)"] --> R["Radar<br/>discovery"]
    R --> D["Deterministic engine<br/>assessPatient / assessCohort<br/>(pure, zero cost)"]
    D --> F["Flags +<br/>evidence timeline"]
    F --> E["On-demand grounded<br/>explanation (Foundry IQ)"]
    E -. "on failure" .-> X["Deterministic<br/>fallback rationale"]
```

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
```

By default the app runs in MOCK mode (no network, no cost): discovery and explanation read committed fixtures. To enable the live grounded path, set the following in `.env.local`:

```
MOCK=false
AZURE_SEARCH_ENDPOINT=...
AZURE_SEARCH_KNOWLEDGE_BASE=...
AZURE_SEARCH_API_KEY=...
AZURE_SEARCH_API_VERSION=2026-05-01-preview
```

## Tests

```bash
npm test         # unit, contract, and cost-guard tests
npm run e2e      # Playwright smoke test
```

## Stack

Next.js 16 (App Router, React 19), TypeScript, Tailwind v4, Vitest, Playwright, and Microsoft Foundry IQ (agentic retrieval over Azure AI Search).

## Safety

Decision support only, not medical advice. All patients are synthetic; the project contains no real patient data.
