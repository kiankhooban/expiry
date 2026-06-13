<div align="center">

# Expiry

### Medicine changes. Charts don't. Expiry catches the gap.

A clinical decision-support tool that flags treatments whose evidence has already been reversed by an updated guideline, so a clinician never acts on yesterday's standard of care.

[**Live demo →**](https://expiry-gamma.vercel.app) &nbsp;•&nbsp; [Architecture](#how-it-works) &nbsp;•&nbsp; [The ten reversals](#the-ten-reversals) &nbsp;•&nbsp; [Run locally](#run-locally)

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-v4-38BDF8?logo=tailwindcss&logoColor=white)
![Microsoft Foundry IQ](https://img.shields.io/badge/Microsoft-Foundry%20IQ-0078D4?logo=microsoftazure&logoColor=white)
![Tests](https://img.shields.io/badge/tests-186%20passing-3FB950)

</div>

---

## The problem

Every year, large clinical trials overturn treatments that doctors were trained to give. Daily low-dose aspirin for prevention, intensive glucose targets in type 2 diabetes, routine PCI for stable coronary disease: all were once standard care, all later reversed by a pivotal trial. The guidance changes, but the new evidence arrives faster than any one clinician can read, and a patient's chart rarely catches up.

Expiry closes that gap. It scans a patient against the treatments that have been reversed and flags the ones that still apply, before anyone acts on them.

## What it does

- **Radar** (`/`) catalogs ten real reversals across six specialties, each showing the old recommendation, the current guideline, and the pivotal trial that flipped it, with citations.
- **Cohort** (`/cohort`) scans 60 synthetic patients against all ten reversals at once and reports who is flagged and who is clear, with a status filter. Population-wide surveillance, not a pre-filtered hit list.
- **Patient Lab** (`/try`) lets you build or tweak a patient from scratch and watch the engine decide which reversals apply, live, as you type. Proof that the tool generalizes beyond the fixed cohort.
- **Grounded Explain** turns a single flag into a cited, patient-specific rationale on demand, retrieved and reasoned over the real guideline documents.

## How it works

Expiry is built on one principle: **LLM at the edges, deterministic in the core.** The safety-critical "does this reversal apply to this patient" decision stays reproducible and auditable. The language model is reserved for the one place it adds the most value: explaining a flag, with citations, when a clinician asks.

```mermaid
flowchart LR
    G["Guideline KB<br/>(Microsoft Foundry IQ)"] --> R["Radar<br/>discovery"]
    R --> D["Deterministic engine<br/>assessPatient / assessCohort<br/>(pure, zero cost)"]
    D --> F["Flags +<br/>evidence timeline"]
    F --> E["On-demand grounded<br/>explanation (Foundry IQ)"]
    E -. "on failure" .-> X["Deterministic<br/>fallback rationale"]
```

The pipeline has four stages:

1. **Guidelines.** Superseded and current guideline documents live in a Microsoft Foundry IQ knowledge base.
2. **Radar.** A discovery step surfaces each reversal: the old recommendation, the current one, and the pivotal trial that overturned it.
3. **Deterministic flagging.** A pure, tested rules engine (`assessPatient` / `assessCohort`) decides whether each reversal applies to a patient. Flagging makes **no LLM and no network calls**: it is deterministic and free, a property locked in place by a dedicated cost-guard test. This is what runs across an entire cohort, so the expensive work never happens at scale.
4. **Grounded explanation.** This is the only place the LLM works. On demand, for a single flag a clinician chooses to inspect, one Foundry IQ retrieval produces a cited, patient-specific rationale grounded in the guideline documents, along with a step-by-step reasoning trace. If Foundry is unavailable, the app degrades gracefully to the deterministic rationale rather than failing.

Because flagging is deterministic, the same patient always produces the same flags, and a reviewer can trace exactly why. The agentic retrieval is what makes the explanation trustworthy: every claim links back to a source you can open.

## The ten reversals

Ten modules ship today, each a real guideline reversal backed by a named pivotal trial.

| Domain | Reversal |
|---|---|
| Cardiology | Aspirin for primary CVD prevention |
| Cardiology | Class 1C antiarrhythmics after myocardial infarction |
| Cardiology | Routine PCI for stable coronary artery disease |
| Cardiology | Routine oxygen in myocardial infarction |
| Endocrinology | Intensive glucose control in type 2 diabetes |
| Endocrinology | Hormone therapy for chronic disease prevention |
| Oncology | PSA screening in men aged 70+ |
| Nephrology | Renal artery stenting for atherosclerotic stenosis |
| Orthopedics | Arthroscopy for degenerative meniscal tear |
| Perioperative Medicine | Beta-blocker initiation before noncardiac surgery |

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, React 19, async params) |
| Language | TypeScript, strict |
| UI | Tailwind v4, Base UI primitives, lucide icons |
| Retrieval / reasoning | Microsoft Foundry IQ (agentic retrieval over Azure AI Search) |
| Testing | Vitest (unit, contract, cost-guard), Playwright (e2e) |
| Hosting | Vercel |

## Project structure

```
app/                 routes: / (radar), /cohort, /patient/[id], /try, and 3 API routes
components/          UI: RadarPanel, CohortDashboard, PatientReport, PatientLab, FlagCard, ...
lib/reversals/       the pure engine: assessPatient / assessCohort + 10 reversal modules
lib/agent.ts         Foundry IQ retrieval + activity-to-trace mapping
data/                synthetic cohort and Patient Lab presets
tests/               unit, contract, cost-guard, and Playwright suites
```

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
```

By default the app runs in **MOCK mode** (no network, no cost): discovery and explanation read committed fixtures, so the full UI works offline. To enable the live grounded path, set the following in `.env.local`:

```bash
MOCK=false
AZURE_SEARCH_ENDPOINT=...
AZURE_SEARCH_KNOWLEDGE_BASE=...
AZURE_SEARCH_API_KEY=...
AZURE_SEARCH_API_VERSION=2026-05-01-preview
```

## Tests

```bash
npm test         # unit, contract, and cost-guard tests (186 passing)
npm run e2e      # Playwright smoke tests
```

The cost-guard test is load-bearing: it asserts the flagging path makes no LLM or network calls, so the "deterministic in the core" guarantee cannot silently regress.

## Safety and data

Decision support only, not medical advice. Every patient in this project is **synthetic**: the repository contains no real patient data and no PHI. Guideline summaries are simplified for demonstration and should not be used for clinical decisions.

## About

Built for the **Microsoft Agents League** hackathon (Reasoning Agents track), showcasing Microsoft Foundry IQ as the grounding layer for an agentic, citation-backed clinical explanation. The architecture deliberately keeps the reasoning agent at the edge of an otherwise deterministic system, so the agent's judgment is auditable and its cost is bounded.
