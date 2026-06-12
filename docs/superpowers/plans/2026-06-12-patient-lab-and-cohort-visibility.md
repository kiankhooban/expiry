# Patient Lab + Full Cohort Visibility Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Expiry feel like a real tool by showing all 60 patients (flagged + clear) on the cohort page and adding a `/try` Patient Lab where a user builds or tweaks a patient and watches the real deterministic engine flag reversals live.

**Architecture:** Two slices. (1) Cohort: widen the pure `summarizeCohort` to emit all patients with a `status` field, then add a status filter and clear-row rendering to the existing `CohortDashboard`. (2) Patient Lab: a client page that holds a `Patient` in state and runs the pure `assessPatient(patient, registry)` in the browser via `useMemo`, with no network and no cost. A dedicated presentational flag card (no Foundry "Explain") renders results.

**Tech Stack:** Next.js 16 (App Router, React 19), TypeScript, Tailwind v4, base-ui primitives, Vitest, Playwright.

**Hard rules:** No em dashes anywhere. Synthetic data only, no PHI, no gastric/aspiration/ultrasound content. Match the existing design system. Surgical changes only.

---

## File structure

- `lib/cohort-summary.ts` — modify: `CohortRow` gains `status`; `summarizeCohort` emits all patients.
- `tests/cohort-summary.test.ts` — modify: assert all patients present with `status`.
- `components/CohortDashboard.tsx` — modify: status filter + clear-row rendering + header copy.
- `components/PatientReport.tsx` — modify: tighten the existing zero-flag copy.
- `data/presets.ts` — create: `blankPatient()` factory + `PRESETS`.
- `tests/presets.test.ts` — create: blank patient flags nothing.
- `components/patient-lab/Toggle.tsx` — create: on-brand switch control.
- `components/patient-lab/PatientForm.tsx` — create: grouped inputs.
- `components/patient-lab/LabFlag.tsx` — create: presentational flag card, no Explain.
- `components/PatientLab.tsx` — create: orchestrator + live result panel.
- `app/try/page.tsx` — create: route shell.
- `components/SiteNav.tsx` — modify: add "Try it" nav link.
- `tests/e2e/try.spec.ts` — create: Playwright smoke.

---

## Task 1: Cohort data layer emits all patients with status

**Files:**
- Modify: `lib/cohort-summary.ts`
- Test: `tests/cohort-summary.test.ts`

- [ ] **Step 1: Update the failing test first.** In `tests/cohort-summary.test.ts`, replace the test named `'rows contains only flagged patients'` with the two tests below, and add the `status` assertions. Leave the other tests as is.

```ts
  it('rows contains all patients with a status field', () => {
    const summary = summarizeCohort([
      { patient: makePatient('p1'), flags: [makeFlag()] },
      { patient: makePatient('p2'), flags: [] },
      { patient: makePatient('p3'), flags: [] },
    ]);
    expect(summary.rows).toHaveLength(3);
    const byId = Object.fromEntries(summary.rows.map((r) => [r.patientId, r]));
    expect(byId['p1'].status).toBe('flagged');
    expect(byId['p2'].status).toBe('clear');
    expect(byId['p3'].status).toBe('clear');
  });

  it('clear rows have zero flags and empty severities/domains', () => {
    const summary = summarizeCohort([
      { patient: makePatient('p2'), flags: [] },
    ]);
    const row = summary.rows[0];
    expect(row.flagCount).toBe(0);
    expect(row.severities).toEqual([]);
    expect(row.domains).toEqual([]);
  });

  it('sorts flagged patients before clear patients', () => {
    const summary = summarizeCohort([
      { patient: makePatient('clear1'), flags: [] },
      { patient: makePatient('flagged1'), flags: [makeFlag()] },
    ]);
    expect(summary.rows[0].patientId).toBe('flagged1');
    expect(summary.rows[1].patientId).toBe('clear1');
  });
```

- [ ] **Step 2: Run to verify failure.**

Run: `npm test -- cohort-summary`
Expected: FAIL (rows currently only include flagged patients; `status` does not exist).

- [ ] **Step 3: Implement.** In `lib/cohort-summary.ts`, add `status` to `CohortRow` and rebuild `rows` from all results. Replace the `CohortRow` interface and the `rows` construction + sort block with:

```ts
export interface CohortRow {
  patientId: string;
  name: string;
  age: number;
  sex: Patient['sex'];
  status: 'flagged' | 'clear';
  flagCount: number;
  severities: Severity[];
  topSeverity: Severity;
  domains: string[];
}
```

```ts
  const rows: CohortRow[] = results.map(({ patient, flags }) => {
    const flagged = flags.length > 0;
    return {
      patientId: patient.id,
      name: patient.name,
      age: patient.age,
      sex: patient.sex,
      status: flagged ? 'flagged' : 'clear',
      flagCount: flags.length,
      severities: flags.map((f) => f.severity),
      topSeverity: flagged ? topSeverity(flags) : 'moderate',
      domains: [...new Set(flags.map((f) => f.domain))],
    };
  });

  // Sort: flagged first (critical to high to moderate, then flagCount desc),
  // then clear patients after, ordered by patientId.
  rows.sort((a, b) => {
    if (a.status !== b.status) return a.status === 'flagged' ? -1 : 1;
    if (a.status === 'clear') return a.patientId.localeCompare(b.patientId);
    const rankDiff = SEVERITY_RANK[a.topSeverity] - SEVERITY_RANK[b.topSeverity];
    if (rankDiff !== 0) return rankDiff;
    return b.flagCount - a.flagCount;
  });
```

Leave `flaggedResults`, `flaggedPatients`, `totalFlags`, `severityCounts`, and the rest of the summary unchanged.

- [ ] **Step 4: Run to verify pass.**

Run: `npm test -- cohort-summary`
Expected: PASS.

- [ ] **Step 5: Commit.**

```bash
git add lib/cohort-summary.ts tests/cohort-summary.test.ts
git commit -m "feat(cohort): summarizeCohort emits all patients with flagged/clear status"
```

---

## Task 2: Cohort UI shows all 60 with a status filter and clear rows

**Files:**
- Modify: `components/CohortDashboard.tsx`

Read the current file before editing; reuse its existing class conventions (the `SeverityPills` button pattern, `MetricCard`, `WorklistRow`).

- [ ] **Step 1: Add the status filter type and pills.** Near `type SeverityFilter`, add:

```tsx
type StatusFilter = 'all' | 'flagged' | 'clear'

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'flagged', label: 'Flagged' },
  { value: 'clear', label: 'Clear' },
]

function StatusPills({
  value,
  onChange,
}: {
  value: StatusFilter
  onChange: (v: StatusFilter) => void
}) {
  return (
    <div role="group" aria-label="Filter by status" className="flex flex-wrap items-center gap-1">
      {STATUS_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={cn(
            'rounded-full border px-3.5 py-1 text-xs font-medium transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
            value === opt.value
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-foreground'
          )}
          style={{ transitionTimingFunction: 'var(--ease-out)', transitionDuration: '160ms' }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

function ClearBadge() {
  return (
    <span
      aria-label="Status: clear"
      className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground"
    >
      Clear
    </span>
  )
}
```

- [ ] **Step 2: Add status state and compose it into the filter.** In `CohortDashboard`, add `const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')`. Update the `filtered` memo predicate to include status, and add `statusFilter` to its dependency array:

```tsx
  const filtered = useMemo<CohortRow[]>(() => {
    return summary.rows.filter((row) => {
      const passStatus = statusFilter === 'all' || row.status === statusFilter
      const passSeverity =
        severityFilter === 'all' || row.severities.includes(severityFilter)
      const passDomain =
        domainFilter === 'all' || row.domains.includes(domainFilter)
      return passStatus && passSeverity && passDomain
    })
  }, [summary.rows, statusFilter, severityFilter, domainFilter])

  const isFiltered =
    statusFilter !== 'all' || severityFilter !== 'all' || domainFilter !== 'all'
```

- [ ] **Step 3: Render the status pills and an accurate count.** Compute `const clearPatients = summary.totalPatients - summary.flaggedPatients` at the top of the component. In the filters section, add `<StatusPills value={statusFilter} onChange={setStatusFilter} />` as the first control (before `SeverityPills`). Update the header paragraph in the `cohort-headline` section to:

```tsx
        <p className="max-w-lg text-base text-muted-foreground">
          Reviewed{' '}
          <strong className="font-mono font-bold text-foreground">{summary.totalPatients}</strong>{' '}
          patients:{' '}
          <strong className="font-mono font-bold text-foreground">{summary.flaggedPatients}</strong>{' '}
          flagged,{' '}
          <strong className="font-mono font-bold text-foreground">{clearPatients}</strong>{' '}
          clear, across{' '}
          <strong className="font-mono font-bold text-foreground">{summary.domainsAffected}</strong>{' '}
          reversal domains.
        </p>
```

- [ ] **Step 4: Render clear rows differently.** In `WorklistRow`, branch on `row.status`. Replace the Severity, Flags, and Domains `<td>` cells with:

```tsx
      <td className="px-4 py-3.5">
        {row.status === 'flagged' ? <SeverityBadge severity={row.topSeverity} /> : <ClearBadge />}
      </td>

      <td className="px-4 py-3.5">
        {row.status === 'flagged' ? (
          <>
            <span className="font-mono text-xs text-foreground">{row.flagCount}</span>
            <span className="ml-1 text-xs text-muted-foreground">
              {row.flagCount === 1 ? 'reversal' : 'reversals'}
            </span>
          </>
        ) : (
          <span className="font-mono text-xs text-muted-foreground/50">0</span>
        )}
      </td>

      <td className="px-4 py-3.5">
        {row.status === 'flagged' ? (
          <DomainChips domains={row.domains} />
        ) : (
          <span className="text-xs text-muted-foreground/40">No reversals apply</span>
        )}
      </td>
```

Also dim clear rows slightly: in the `WorklistRow` `<tr>` className, append `cn(..., row.status === 'clear' && 'opacity-70')`.

- [ ] **Step 5: Update the empty state copy.** In `EmptyState`, change the non-filtered message from `'No flagged patients in this cohort.'` to `'No patients in this cohort.'` (the all-clear case is now unreachable with real data but keep the copy accurate).

- [ ] **Step 6: Typecheck and run the suite.**

Run: `npx tsc --noEmit && npm test`
Expected: PASS (no type errors; all unit tests green).

- [ ] **Step 7: Commit.**

```bash
git add components/CohortDashboard.tsx
git commit -m "feat(cohort): show all 60 patients with status filter and clear rows"
```

---

## Task 3: Tighten the clear-patient page copy

**Files:**
- Modify: `components/PatientReport.tsx`

The zero-flag branch already exists. Make the copy explicit that all modules were checked.

- [ ] **Step 1: Edit the copy.** In `PatientReport.tsx`, in the summary-line block, change the zero-flag paragraph text from `No active guideline reversals apply to this patient.` to:

```tsx
            No active guideline reversals. Reviewed against all 10 reversal modules.
```

- [ ] **Step 2: Typecheck.**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit.**

```bash
git add components/PatientReport.tsx
git commit -m "feat(patient): explicit clear-patient empty state copy"
```

---

## Task 4: Preset patients and blank factory

**Files:**
- Create: `data/presets.ts`
- Test: `tests/presets.test.ts`

- [ ] **Step 1: Write the failing test.**

```ts
import { describe, it, expect } from 'vitest';
import { blankPatient, PRESETS } from '@/data/presets';
import { assessPatient } from '@/lib/reversals/engine';
import { registry } from '@/lib/reversals/registry';

describe('blankPatient', () => {
  it('produces a patient that flags nothing', () => {
    expect(assessPatient(blankPatient(), registry)).toEqual([]);
  });
});

describe('PRESETS', () => {
  it('every preset builds a usable patient', () => {
    expect(PRESETS.length).toBeGreaterThanOrEqual(3);
    for (const preset of PRESETS) {
      const p = preset.build();
      expect(typeof p.age).toBe('number');
      expect(p.conditions).toBeDefined();
      expect(p.medications).toBeDefined();
      // assessPatient must not throw on any preset.
      expect(() => assessPatient(p, registry)).not.toThrow();
    }
  });
});
```

- [ ] **Step 2: Run to verify failure.**

Run: `npm test -- presets`
Expected: FAIL ("Cannot find module '@/data/presets'").

- [ ] **Step 3: Implement.** Create `data/presets.ts`. Before writing, confirm three valid ids in `data/cohort.ts` by checking each patient const's `id` field (they are hyphenated, e.g. `asp-003`). Pick two flagged ids and one clean id that actually exist.

```ts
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

// NOTE: confirm these ids exist in data/cohort.ts before finalizing.
export const PRESETS: Preset[] = [
  { key: 'blank', label: 'New blank patient', build: blankPatient },
  { key: 'asp-003', label: 'Aspirin reversal example', build: () => fromCohort('asp-003', 'Aspirin example') },
  { key: 'glc-003', label: 'Glucose reversal example', build: () => fromCohort('glc-003', 'Glucose example') },
  { key: 'clean-001', label: 'Low-risk patient', build: () => fromCohort('clean-001', 'Low-risk example') },
];
```

- [ ] **Step 4: Run to verify pass.** If a preset id is wrong the test throws; fix the id to a real one from `data/cohort.ts`.

Run: `npm test -- presets`
Expected: PASS.

- [ ] **Step 5: Commit.**

```bash
git add data/presets.ts tests/presets.test.ts
git commit -m "feat(lab): blankPatient factory and cohort-derived presets"
```

---

## Task 5: Toggle control

**Files:**
- Create: `components/patient-lab/Toggle.tsx`

- [ ] **Step 1: Implement.** A switch using the existing `aria` button pattern (no new dependency).

```tsx
'use client'

import { cn } from '@/lib/utils'

export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
        checked
          ? 'border-primary/40 bg-primary/8 text-foreground'
          : 'border-border bg-card text-muted-foreground hover:border-primary/25'
      )}
      style={{ transitionTimingFunction: 'var(--ease-out)', transitionDuration: '150ms' }}
    >
      <span>{label}</span>
      <span
        className={cn(
          'relative h-4 w-7 shrink-0 rounded-full transition-colors',
          checked ? 'bg-primary' : 'bg-muted-foreground/30'
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 size-3 rounded-full bg-white transition-transform',
            checked ? 'translate-x-3.5' : 'translate-x-0.5'
          )}
        />
      </span>
    </button>
  )
}
```

- [ ] **Step 2: Typecheck.**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit.**

```bash
git add components/patient-lab/Toggle.tsx
git commit -m "feat(lab): on-brand toggle switch control"
```

---

## Task 6: Patient form (grouped inputs)

**Files:**
- Create: `components/patient-lab/PatientForm.tsx`

This component is presentational: it receives the `patient` and a `setPatient` callback, and renders the five groups. Use the field-list arrays so the JSX stays small.

- [ ] **Step 1: Implement.**

```tsx
'use client'

import type { Patient, PatientConditions, PatientMedications, PatientOrders } from '@/lib/reversals/types'
import { Toggle } from '@/components/patient-lab/Toggle'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const CONDITION_FIELDS: { key: keyof PatientConditions; label: string }[] = [
  { key: 'priorMI', label: 'Prior MI' },
  { key: 'ischemicStroke', label: 'Ischemic stroke' },
  { key: 'angina', label: 'Angina' },
  { key: 'revascularization', label: 'Revascularization' },
  { key: 'heartFailure', label: 'Heart failure' },
  { key: 'ckd', label: 'Chronic kidney disease' },
  { key: 'type2Diabetes', label: 'Type 2 diabetes' },
  { key: 'stableCAD', label: 'Stable CAD' },
  { key: 'kneeOA', label: 'Knee osteoarthritis' },
  { key: 'degenerativeMeniscalTear', label: 'Degenerative meniscal tear' },
  { key: 'renalArteryStenosis', label: 'Renal artery stenosis' },
  { key: 'hysterectomy', label: 'Hysterectomy' },
  { key: 'menopausal', label: 'Menopausal' },
  { key: 'vasomotorSymptoms', label: 'Vasomotor symptoms' },
]

const MEDICATION_TOGGLES: { key: keyof PatientMedications; label: string }[] = [
  { key: 'aspirin', label: 'Aspirin' },
  { key: 'anticoagulantOrNsaid', label: 'Anticoagulant or NSAID' },
  { key: 'insulinOrSulfonylurea', label: 'Insulin or sulfonylurea' },
  { key: 'systemicHRT', label: 'Systemic HRT' },
  { key: 'class1C', label: 'Class 1C antiarrhythmic' },
  { key: 'betaBlockerChronic', label: 'Chronic beta blocker' },
]

const ORDER_FIELDS: { key: keyof PatientOrders; label: string }[] = [
  { key: 'pendingPSAScreen', label: 'Pending PSA screen' },
  { key: 'scheduledNoncardiacSurgery', label: 'Scheduled noncardiac surgery' },
  { key: 'betaBlockerNaive', label: 'Beta-blocker naive' },
  { key: 'electivePCIReferralStableCAD', label: 'Elective PCI referral (stable CAD)' },
  { key: 'renalStentReferral', label: 'Renal stent referral' },
  { key: 'oxygenOrderInMI', label: 'Oxygen order in MI' },
]

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[0.7rem] font-semibold uppercase tracking-widest text-muted-foreground">
        {title}
      </h2>
      {children}
    </section>
  )
}

function NumberField({
  label,
  value,
  onChange,
  nullable = false,
}: {
  label: string
  value: number | null
  onChange: (v: number | null) => void
  nullable?: boolean
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <Input
        type="number"
        value={value ?? ''}
        onChange={(e) => {
          const raw = e.target.value
          if (raw === '') {
            onChange(nullable ? null : 0)
          } else {
            onChange(Number(raw))
          }
        }}
      />
    </label>
  )
}

export function PatientForm({
  patient,
  setPatient,
}: {
  patient: Patient
  setPatient: (p: Patient) => void
}) {
  const setCond = (k: keyof PatientConditions, v: boolean) =>
    setPatient({ ...patient, conditions: { ...patient.conditions, [k]: v } })
  const setMed = (k: keyof PatientMedications, v: boolean) =>
    setPatient({ ...patient, medications: { ...patient.medications, [k]: v } })
  const setOrder = (k: keyof PatientOrders, v: boolean) =>
    setPatient({ ...patient, orders: { ...patient.orders, [k]: v } })

  return (
    <div className="flex flex-col gap-7">
      {/* Demographics */}
      <Section title="Demographics">
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Name</span>
            <Input
              type="text"
              value={patient.name}
              onChange={(e) => setPatient({ ...patient, name: e.target.value })}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Age</span>
            <Input
              type="number"
              value={patient.age}
              onChange={(e) => setPatient({ ...patient, age: Number(e.target.value) || 0 })}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Sex</span>
            <select
              value={patient.sex}
              onChange={(e) => setPatient({ ...patient, sex: e.target.value as Patient['sex'] })}
              className={cn(
                'h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1'
              )}
            >
              <option value="male">male</option>
              <option value="female">female</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Race</span>
            <select
              value={patient.race}
              onChange={(e) => setPatient({ ...patient, race: e.target.value as Patient['race'] })}
              className={cn(
                'h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1'
              )}
            >
              <option value="white">white</option>
              <option value="african_american">african american</option>
              <option value="other">other</option>
            </select>
          </label>
        </div>
      </Section>

      {/* Conditions */}
      <Section title="Conditions">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {CONDITION_FIELDS.map((f) => (
            <Toggle
              key={f.key}
              label={f.label}
              checked={patient.conditions[f.key]}
              onChange={(v) => setCond(f.key, v)}
            />
          ))}
        </div>
      </Section>

      {/* Medications */}
      <Section title="Medications">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {MEDICATION_TOGGLES.map((f) => (
            <Toggle
              key={f.key}
              label={f.label}
              checked={patient.medications[f.key]}
              onChange={(v) => setMed(f.key, v)}
            />
          ))}
        </div>
        <NumberField
          label="Antihypertensive count"
          value={patient.medications.antihypertensiveCount}
          onChange={(v) =>
            setPatient({
              ...patient,
              medications: { ...patient.medications, antihypertensiveCount: v ?? 0 },
            })
          }
        />
      </Section>

      {/* Observations */}
      <Section title="Observations">
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="ASCVD risk %"
            value={patient.observations.ascvdRiskPct}
            onChange={(v) =>
              setPatient({ ...patient, observations: { ...patient.observations, ascvdRiskPct: v ?? 0 } })
            }
          />
          <NumberField label="HbA1c %" nullable value={patient.observations.hba1c}
            onChange={(v) => setPatient({ ...patient, observations: { ...patient.observations, hba1c: v } })} />
          <NumberField label="LVEF %" nullable value={patient.observations.lvef}
            onChange={(v) => setPatient({ ...patient, observations: { ...patient.observations, lvef: v } })} />
          <NumberField label="O2 sat %" nullable value={patient.observations.o2sat}
            onChange={(v) => setPatient({ ...patient, observations: { ...patient.observations, o2sat: v } })} />
          <NumberField label="Systolic BP" nullable value={patient.observations.systolicBP}
            onChange={(v) => setPatient({ ...patient, observations: { ...patient.observations, systolicBP: v } })} />
          <NumberField label="Total cholesterol" nullable value={patient.observations.totalChol}
            onChange={(v) => setPatient({ ...patient, observations: { ...patient.observations, totalChol: v } })} />
          <NumberField label="HDL" nullable value={patient.observations.hdl}
            onChange={(v) => setPatient({ ...patient, observations: { ...patient.observations, hdl: v } })} />
          <NumberField label="Kellgren-Lawrence grade" nullable value={patient.observations.kellgrenLawrenceGrade}
            onChange={(v) => setPatient({ ...patient, observations: { ...patient.observations, kellgrenLawrenceGrade: v } })} />
        </div>
        <Toggle
          label="Smoker"
          checked={patient.observations.smoker}
          onChange={(v) => setPatient({ ...patient, observations: { ...patient.observations, smoker: v } })}
        />
      </Section>

      {/* Orders */}
      <Section title="Orders">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {ORDER_FIELDS.map((f) => (
            <Toggle
              key={f.key}
              label={f.label}
              checked={patient.orders[f.key]}
              onChange={(v) => setOrder(f.key, v)}
            />
          ))}
        </div>
      </Section>
    </div>
  )
}
```

- [ ] **Step 2: Typecheck.**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit.**

```bash
git add components/patient-lab/PatientForm.tsx
git commit -m "feat(lab): grouped patient form (demographics, conditions, meds, obs, orders)"
```

---

## Task 7: Presentational lab flag card (no Explain)

**Files:**
- Create: `components/patient-lab/LabFlag.tsx`

Mirrors the static parts of `components/FlagCard.tsx` (domain, severity, title, why-flagged, evidence timeline) but omits the Foundry "Explain" button, so the lab stays deterministic and zero cost. Copy the exact shadow class string from `FlagCard`.

- [ ] **Step 1: Implement.**

```tsx
import { SeverityBadge } from '@/components/SeverityBadge'
import { EvidenceTimeline } from '@/components/EvidenceTimeline'
import type { Flag, Severity } from '@/lib/reversals/types'
import { cn } from '@/lib/utils'

const SEVERITY_ACCENT: Record<Severity, string> = {
  critical: 'border-l-sev-critical',
  high: 'border-l-sev-high',
  moderate: 'border-l-border',
}

export function LabFlag({ flag }: { flag: Flag }) {
  return (
    <article
      className={cn(
        'flex flex-col gap-4 rounded-[18px] border bg-card p-5 border-l-4',
        SEVERITY_ACCENT[flag.severity],
        'shadow-[0_2px_12px_-2px_oklch(from_var(--primary)_l_c_h_/_0.10),0_1px_3px_oklch(0_0_0_/_0.06)]'
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[0.7rem] font-semibold uppercase tracking-widest text-muted-foreground">
          {flag.domain}
        </span>
        <SeverityBadge severity={flag.severity} />
      </div>
      <h3 className="font-display text-xl font-medium leading-snug text-foreground">
        {flag.title}
      </h3>
      <div className="rounded-lg bg-muted/50 px-3 py-2.5">
        <p className="text-[0.68rem] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
          Why flagged
        </p>
        <p className="text-[0.8rem] leading-relaxed text-foreground/80">{flag.reason}</p>
      </div>
      <EvidenceTimeline flag={flag} />
    </article>
  )
}
```

- [ ] **Step 2: Typecheck.**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit.**

```bash
git add components/patient-lab/LabFlag.tsx
git commit -m "feat(lab): presentational flag card without Foundry explain"
```

---

## Task 8: Patient Lab orchestrator

**Files:**
- Create: `components/PatientLab.tsx`

- [ ] **Step 1: Implement.** Holds the patient in state, recomputes flags live, renders the preset picker, the form, and a sticky result panel.

```tsx
'use client'

import { useMemo, useState } from 'react'
import { assessPatient } from '@/lib/reversals/engine'
import { registry } from '@/lib/reversals/registry'
import { blankPatient, PRESETS } from '@/data/presets'
import { PatientForm } from '@/components/patient-lab/PatientForm'
import { LabFlag } from '@/components/patient-lab/LabFlag'
import { SeverityBadge } from '@/components/SeverityBadge'
import type { Patient, Severity } from '@/lib/reversals/types'
import { cn } from '@/lib/utils'

const SEV_RANK: Record<Severity, number> = { critical: 0, high: 1, moderate: 2 }

export function PatientLab() {
  const [patient, setPatient] = useState<Patient>(() => blankPatient())

  const flags = useMemo(() => assessPatient(patient, registry), [patient])
  const sorted = useMemo(
    () => [...flags].sort((a, b) => SEV_RANK[a.severity] - SEV_RANK[b.severity]),
    [flags]
  )
  const topSeverity = sorted.length > 0 ? sorted[0].severity : null

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      <section aria-labelledby="lab-headline" className="mb-8 flex flex-col gap-3">
        <h1
          id="lab-headline"
          className="font-display text-4xl font-medium leading-tight tracking-tight text-foreground sm:text-5xl"
        >
          Try{' '}
          <em className="font-display italic text-primary">a patient</em>
        </h1>
        <p className="max-w-lg text-base text-muted-foreground">
          Build or tweak a patient and watch the deterministic engine check all 10 reversal
          modules live. No data is stored.
        </p>
        <div className="flex items-center gap-2">
          <label htmlFor="preset" className="text-xs font-medium text-muted-foreground">
            Start from
          </label>
          <select
            id="preset"
            defaultValue="blank"
            onChange={(e) => {
              const preset = PRESETS.find((p) => p.key === e.target.value)
              if (preset) setPatient(preset.build())
            }}
            className={cn(
              'h-8 rounded-full border border-border bg-card px-3 text-xs font-medium text-foreground',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1'
            )}
          >
            {PRESETS.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_minmax(320px,420px)]">
        {/* Form */}
        <div className="rounded-[18px] border border-border bg-card/60 p-5 sm:p-6">
          <PatientForm patient={patient} setPatient={setPatient} />
        </div>

        {/* Live result panel */}
        <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Live assessment">
          <div className="mb-4 flex items-center justify-between gap-2 rounded-[18px] border border-border bg-card px-5 py-4">
            <div className="flex flex-col">
              <span className="font-display text-lg font-medium text-foreground">{patient.name}</span>
              <span className="font-mono text-xs text-muted-foreground">
                {patient.age}y {patient.sex}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {topSeverity && <SeverityBadge severity={topSeverity} />}
              <span className="font-mono text-sm text-foreground">
                {flags.length} {flags.length === 1 ? 'flag' : 'flags'}
              </span>
            </div>
          </div>

          {sorted.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-[18px] border border-border bg-card px-5 py-12 text-center">
              <span className="font-mono text-2xl text-muted-foreground/40">0</span>
              <p className="text-sm text-muted-foreground">
                Clear: no active reversals. Checked against all 10 modules.
              </p>
            </div>
          ) : (
            <ol className="flex flex-col gap-4" aria-label="Live reversal flags">
              {sorted.map((flag) => (
                <li key={flag.moduleId}>
                  <LabFlag flag={flag} />
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Typecheck.**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 3: Commit.**

```bash
git add components/PatientLab.tsx
git commit -m "feat(lab): PatientLab orchestrator with live deterministic assessment"
```

---

## Task 9: Route and nav link

**Files:**
- Create: `app/try/page.tsx`
- Modify: `components/SiteNav.tsx`

- [ ] **Step 1: Create the route shell.**

```tsx
import { PatientLab } from '@/components/PatientLab'

export default function TryPage() {
  return (
    <main className="min-h-[100dvh]">
      <PatientLab />
    </main>
  )
}
```

- [ ] **Step 2: Add the nav link.** In `components/SiteNav.tsx`, extend `NAV_LINKS`:

```tsx
const NAV_LINKS = [
  { label: 'Radar', href: '/' },
  { label: 'Cohort', href: '/cohort' },
  { label: 'Try it', href: '/try' },
] as const
```

- [ ] **Step 3: Build to confirm the client bundle compiles (engine import in the browser).**

Run: `npm run build`
Expected: PASS. If the build fails because a reversal module pulls a server-only import, that module must be refactored to stay pure; report it rather than guessing.

- [ ] **Step 4: Commit.**

```bash
git add app/try/page.tsx components/SiteNav.tsx
git commit -m "feat(lab): /try route and nav link"
```

---

## Task 10: Playwright smoke test

**Files:**
- Create: `tests/e2e/try.spec.ts`

Read `tests/e2e/smoke.spec.ts` first to match selector conventions (role/aria based, never trigger Foundry).

- [ ] **Step 1: Write the test.**

```ts
import { test, expect } from '@playwright/test'

/**
 * Patient Lab smoke test. Deterministic, zero cost: never hits /api/explain.
 */
test.describe('patient lab', () => {
  test('blank patient is clear; aspirin + age 62 flags aspirin', async ({ page }) => {
    await page.goto('/try')

    // Blank patient starts clear.
    await expect(page.getByText(/no active reversals/i)).toBeVisible()

    // Set age to 62.
    const age = page.getByRole('spinbutton', { name: /age/i })
    await age.fill('62')

    // Toggle Aspirin on.
    await page.getByRole('switch', { name: 'Aspirin' }).click()

    // The aspirin flag appears in the live panel.
    await expect(
      page.getByRole('heading', { name: /aspirin for primary cvd prevention/i })
    ).toBeVisible()
  })
})
```

- [ ] **Step 2: Run the e2e test.**

Run: `npm run e2e -- try`
Expected: PASS. If the age field is not found by the `spinbutton` role+name, adjust the accessible name in `PatientForm` (wrap the number input label so the accessible name is "Age").

- [ ] **Step 3: Run the full suite.**

Run: `npm test && npm run build`
Expected: all unit tests PASS, build PASS.

- [ ] **Step 4: Commit.**

```bash
git add tests/e2e/try.spec.ts
git commit -m "test(lab): Playwright smoke for /try patient lab"
```

---

## Task 11: Extend /api/explain to accept a custom patient

**Files:**
- Modify: `app/api/explain/route.ts`
- Test: `tests/api-explain.test.ts`

Read the current route first. It currently resolves the patient by `patientId` from the fixed cohort. Add a second accepted body shape `{ patient, moduleId }` for the Patient Lab, keeping the existing `{ patientId, moduleId }` path byte-for-byte in behavior.

- [ ] **Step 1: Write failing tests.** Add to `tests/api-explain.test.ts` (these run in MOCK mode: the test env has no Azure vars so `isMock()` is true, no network). Build a flagged custom patient with the existing test helpers or by importing a known cohort patient and passing it as `patient`.

```ts
import { POST } from '@/app/api/explain/route'
import { patients } from '@/data/cohort'

function req(body: unknown) {
  return new Request('http://localhost/api/explain', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('/api/explain custom patient path', () => {
  it('returns a mock rationale for a flagged custom patient', async () => {
    const aspPatient = patients.find((p) => p.id === 'asp-003')!
    const res = await POST(req({ patient: aspPatient, moduleId: 'aspirin' }))
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(typeof data.rationale).toBe('string')
    expect(data.source).toBe('mock')
  })

  it('rejects a custom patient that is not flagged by the module', async () => {
    const clean = patients.find((p) => p.id === 'clean-001')!
    const res = await POST(req({ patient: clean, moduleId: 'aspirin' }))
    expect(res.status).toBe(400)
  })

  it('rejects a malformed custom patient', async () => {
    const res = await POST(req({ patient: { not: 'a patient' }, moduleId: 'aspirin' }))
    expect(res.status).toBe(400)
  })

  it('still rejects an unknown cohort patientId (existing path intact)', async () => {
    const res = await POST(req({ patientId: 'does-not-exist', moduleId: 'aspirin' }))
    expect(res.status).toBe(400)
  })
})
```

- [ ] **Step 2: Run to verify failure.**

Run: `npm test -- api-explain`
Expected: FAIL (custom-patient body currently has no `patientId`, so it 400s on "missing or blank patientId").

- [ ] **Step 3: Implement.** In `app/api/explain/route.ts`, add `import type { Patient } from '@/lib/reversals/types'`. Replace the validation block that reads `patientId`/`moduleId` and resolves patient+module+assessment (everything from `const b = body as Record<string, unknown>` down to the `if (!assessment.flagged)` check) with:

```ts
  const b = body as Record<string, unknown>;
  const moduleId = b.moduleId;

  if (typeof moduleId !== 'string' || !moduleId.trim()) {
    return Response.json({ error: 'missing or blank moduleId' }, { status: 400 });
  }

  const module = registry.find((m) => m.id === moduleId.trim());
  if (!module) {
    return Response.json({ error: 'Unknown reversal id' }, { status: 400 });
  }

  // Resolve the patient from either a custom payload (Patient Lab) or a cohort id.
  let patient: Patient;
  if (b.patient !== undefined) {
    if (typeof b.patient !== 'object' || b.patient === null || Array.isArray(b.patient)) {
      return Response.json({ error: 'invalid patient' }, { status: 400 });
    }
    patient = b.patient as Patient;
  } else {
    const patientId = b.patientId;
    if (typeof patientId !== 'string' || !patientId.trim()) {
      return Response.json({ error: 'missing or blank patientId' }, { status: 400 });
    }
    const found = patients.find((p) => p.id === patientId.trim());
    if (!found) {
      return Response.json({ error: 'Unknown patient id' }, { status: 400 });
    }
    patient = found;
  }

  // Re-run the deterministic rule server-side. This confirms the flag is real
  // (anti-spoof) and guards against a malformed custom patient, since applies()
  // reads nested fields.
  let assessment: { flagged: boolean; reason: string };
  try {
    assessment = module.applies(patient);
  } catch {
    return Response.json({ error: 'invalid patient' }, { status: 400 });
  }
  if (!assessment.flagged) {
    return Response.json({ error: 'patient is not flagged by this reversal' }, { status: 400 });
  }
```

Leave everything below (the `try { if (isMock()) ... } else live ... catch 500`) unchanged: it already references `patient`, `module`, and `assessment`.

- [ ] **Step 4: Run to verify pass.**

Run: `npm test -- api-explain`
Expected: PASS (new custom-patient tests plus all pre-existing api-explain tests).

- [ ] **Step 5: Commit.**

```bash
git add app/api/explain/route.ts tests/api-explain.test.ts
git commit -m "feat(explain): accept custom patient payload with server-side flag re-verification"
```

---

## Task 12: Add live Explain to the Patient Lab flag card

**Files:**
- Modify: `components/patient-lab/LabFlag.tsx`
- Modify: `components/PatientLab.tsx` (pass `patient` to `LabFlag`)

Add an Explain capability to `LabFlag` that POSTs the full `patient`. Reuse the proven explain UI from `components/FlagCard.tsx` (the button + loading skeleton + success/error result region), but change the fetch body from `{ patientId, moduleId }` to `{ patient, moduleId: flag.moduleId }`. Do NOT modify `FlagCard.tsx` (the real patient pages must stay untouched); duplicating the explain UI here is acceptable and tracked as debt.

- [ ] **Step 1: Implement.** Convert `LabFlag.tsx` to a client component (`'use client'`), add a `patient: Patient` prop, and append the explain section. Use FlagCard's `ExplainState` type and its button/loading/success/error markup verbatim, with the only change being the request body:

```tsx
      const res = await fetch('/api/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient, moduleId: flag.moduleId }),
      })
```

Keep the same `source` handling ('mock' | 'live' | 'fallback', rendering 'fallback' as 'offline'). The static top of the card (domain, severity, title, why-flagged, EvidenceTimeline) stays as built in Gate 2.

- [ ] **Step 2: Pass the patient through.** In `components/PatientLab.tsx`, change the `LabFlag` render to `<LabFlag flag={flag} patient={patient} />`.

- [ ] **Step 3: Typecheck and build.**

Run: `npx tsc --noEmit && npm run build`
Expected: PASS.

- [ ] **Step 4: Commit.**

```bash
git add components/patient-lab/LabFlag.tsx components/PatientLab.tsx
git commit -m "feat(lab): live Foundry Explain on custom patients in Patient Lab"
```

---

## Final verification

- [ ] `npx tsc --noEmit` clean.
- [ ] `npm test` green (cohort-summary, presets, existing suites).
- [ ] `npm run build` succeeds (confirms engine bundles client-side).
- [ ] `npm run e2e` green.
- [ ] Manual: `/cohort` shows 60 rows, status filter works, clear rows render muted; a clear patient page shows the empty state; `/try` updates flags live as fields change.

## Self-review notes (already reconciled)

- Spec Piece 1 (cohort all-60 + status + filter): Tasks 1 and 2. Patient clear state: Task 3 (already partly present).
- Spec Piece 2 (Try-it Option C): Tasks 4 to 9. Presets + blank: Task 4. Form groups + fields match `lib/reversals/types.ts` exactly. No Explain on custom patients: LabFlag (Task 7) omits it by construction.
- Out of scope honored: no save/load, no new API route, no Foundry in the lab.
- Type names used consistently: `CohortRow.status`, `Preset.build`, `Patient` (reversals shape) throughout.
- `data/cohort 2.ts` duplicate: left untouched per the spec.
