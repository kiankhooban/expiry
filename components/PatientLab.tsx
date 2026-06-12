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

          <h2 className="font-display text-lg font-medium text-foreground mb-4">Live assessment</h2>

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
                  <LabFlag flag={flag} patient={patient} />
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>
    </div>
  )
}
