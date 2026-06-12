# Design: Patient Lab + Full Cohort Visibility

Date: 2026-06-12
Status: approved (pending spec review)
Author: Claude (with Kian)

## Goal

Make Expiry feel like a real working tool, not a canned demo, by adding two capabilities:

1. **Full cohort visibility.** The cohort page currently lists only the 25 flagged patients. Show all 60 with a clear/flagged status and a filter, so the product reads as population-wide surveillance rather than a pre-filtered hit list.
2. **Patient Lab (`/try`).** A live page where a user builds or tweaks a patient and watches the real deterministic engine decide which reversals apply, in real time. This proves the tool generalizes beyond the fixed cohort.

Both reuse the existing pure engine. No new backend, no storage, no network, zero cost.

## Constraints

- Match the existing design system: Newsreader serif headings, periwinkle accent `oklch(0.476 0.182 264)`, glass-pill nav, severity badges, `.bg-clinical` wash, existing `components/ui/*` and card components.
- Synthetic data only. No real PHI. No gastric, aspiration, or ultrasound content anywhere.
- No em dashes.
- Surgical changes. Touch only what serves these two features.

## Piece 1: Full cohort visibility

### Data layer: `lib/cohort-summary.ts`

`summarizeCohort` currently maps only `flaggedResults` into `rows`. Change it to map **all** results.

- Add `status: 'flagged' | 'clear'` to `CohortRow`.
- Clear rows: `flagCount: 0`, `severities: []`, `domains: []`, `topSeverity` unused for clear (keep field but only meaningful when flagged).
- Sort: flagged first (critical to high to moderate, then flagCount desc, as today), then clear rows after (by `patientId`).
- Summary totals already include `totalPatients` (60) and `flaggedPatients` (25). Derive `clearPatients = totalPatients - flaggedPatients` in the view.

### UI: `components/CohortDashboard.tsx`

- Header counter line: "60 reviewed | 25 flagged | 35 clear" using existing chip styling.
- Add a segmented filter control (All / Flagged / Clear), glass-pill styled, client-side state, default **All**.
- Clear rows render muted with a small neutral "Clear" badge in place of a severity badge. Reuse `SeverityBadge` styling conventions; add a neutral variant or a plain badge.
- Row click target unchanged (links to `/patient/[id]`).

### Patient page: `components/PatientReport.tsx`

- Add a graceful empty state for a patient with zero flags: "No active reversals. Reviewed against all 10 reversal modules." Styled consistently with the existing report. This is required because clear patients are now reachable.

### Tests

- Update `summarizeCohort` unit test: rows length is 60, every patient present, `status` correct, clear patients have 0 flags, flagged sort order preserved.
- Existing cohort API/contract tests stay green (the API can keep returning the same shape; only `rows` grows and gains `status`).

## Piece 2: Patient Lab (`/try`)

### Route and nav

- `app/try/page.tsx`: thin server shell rendering the client `PatientLab`.
- Add a third nav link in `components/SiteNav.tsx`: label "Try it", href `/try`.

### Components

- `components/PatientLab.tsx` (client): owns a `Patient` (the `lib/reversals/types` shape) in state; orchestrates the form and the live result panel.
- `components/PatientForm.tsx` (client): grouped, collapsible field sections mirroring the patient card. Groups and fields:
  - **Demographics:** name (text), age (number), sex (select: male/female), race (select: white/african_american/other).
  - **Conditions** (toggles): priorMI, ischemicStroke, angina, revascularization, heartFailure, ckd, type2Diabetes, stableCAD, kneeOA, degenerativeMeniscalTear, renalArteryStenosis, hysterectomy, menopausal, vasomotorSymptoms.
  - **Medications:** aspirin, anticoagulantOrNsaid, insulinOrSulfonylurea, systemicHRT, class1C, betaBlockerChronic (toggles); antihypertensiveCount (number).
  - **Observations:** ascvdRiskPct (number), hba1c, lvef, o2sat, systolicBP, totalChol, hdl, kellgrenLawrenceGrade (nullable numbers, blank = null); smoker (toggle).
  - **Orders** (toggles): pendingPSAScreen, scheduledNoncardiacSurgery, betaBlockerNaive, electivePCIReferralStableCAD, renalStentReferral, oxygenOrderInMI.
- One small styled toggle control (no checkbox exists in `components/ui/*` yet). Keep it minimal and on-brand.

### Presets and blank factory: `data/presets.ts`

- 3 to 4 named starting points selected from the synthetic cohort (import from `data/cohort.ts`), each a complete valid `Patient`.
- `blankPatient()`: all booleans false, `antihypertensiveCount: 0`, `ascvdRiskPct: 0`, nullable observations null, a neutral default age (for example 50), sex `male`, race `white`, name "New patient".
- A "Start from" select at the top of the lab chooses a preset or "New blank patient".

### Engine usage and data flow

- Import `assessPatient` and `registry` directly into the client component. The modules are pure TypeScript with no fs, fetch, or env access, so they are safe to bundle for the browser. (Verify during implementation that nothing in the module import graph pulls a server-only dependency.)
- On every field change: `setPatient(next)`, then `useMemo(() => assessPatient(patient, registry), [patient])` recomputes flags synchronously. No network, instant.

### Result panel

- Right column on desktop (sticky), stacked below the form on mobile.
- Header: a mini patient-card summary (name, age, sex, top severity, flag count).
- Body: the resulting flags rendered with the same card styling used on the patient page (reuse or extract the flag-rendering piece from `PatientReport`).
- Zero-flag state: "Clear: no active reversals" consistent with Piece 1's empty state.

### Live Explain on custom patients (added 2026-06-12, supersedes the earlier exclusion)

The Patient Lab DOES get a live Foundry "Explain" on flagged custom patients. Rationale: it is the strongest demo of the "deterministic flag, LLM explanation at the edge" architecture, and Foundry credit is available. To support it, `/api/explain` is extended to accept a custom patient payload in addition to the existing `{ patientId, moduleId }` cohort path:

- New accepted body shape: `{ patient: Patient, moduleId: string }`.
- The server re-runs `module.applies(patient)` to confirm the flag is real (anti-spoof); a not-flagged or malformed patient returns 400.
- The existing cohort path (`{ patientId, moduleId }`) is unchanged, so the real patient pages keep working.
- The deterministic flagging itself remains LLM-free and is still locked by the cost-guard test. Only the per-click Explain spends Foundry credit.

### Deliberately out of scope (YAGNI)

- No save, load, or URL sharing of patients.
- The Playwright e2e for the lab still must NOT click Explain (keeps e2e deterministic and network-free); the custom-patient Explain path is covered by unit tests in MOCK mode instead.

### Tests

- Unit: `blankPatient()` returns a valid Patient that produces zero flags through `assessPatient`.
- Playwright smoke: `/try` loads; selecting a preset shows flags; toggling `aspirin` on and setting age to 62 with no secondary-prevention condition produces the aspirin flag; clearing it removes the flag. Never trigger Foundry.

## Adjacent note (not in scope)

- `data/cohort 2.ts` is a duplicate artifact (Finder/sync). Recommend deletion as a one-line cleanup, but it is pre-existing and will be left unless explicitly approved.

## Success criteria

- Cohort page shows all 60 patients, filterable, with accurate "reviewed / flagged / clear" counts, flagged sorted first.
- A clear patient page shows the no-reversals empty state.
- `/try` lets a user pick a preset or blank patient, edit any field across all five groups, and see real engine flags update live, with a clear state at zero.
- All existing tests stay green; new unit and Playwright tests pass.
- No network calls and no cost on the cohort page or the lab.
