import Link from 'next/link'
import { ArrowLeftIcon } from 'lucide-react'
import type { Patient, Flag, Severity } from '@/lib/reversals/types'
import { FlagCard } from '@/components/FlagCard'

// Sort order: critical > high > moderate
const SEV_RANK: Record<Severity, number> = { critical: 0, high: 1, moderate: 2 }

interface PatientReportProps {
  patient: Patient
  flags: Flag[]
}

// Pick the clinically meaningful, non-null observation fields to surface
function buildObsLine(patient: Patient): string {
  const obs = patient.observations
  const parts: string[] = []

  if (obs.ascvdRiskPct > 0) {
    parts.push(`ASCVD ${obs.ascvdRiskPct.toFixed(1)}%`)
  }
  if (obs.systolicBP != null) {
    parts.push(`SBP ${obs.systolicBP} mmHg`)
  }
  if (obs.hba1c != null) {
    parts.push(`HbA1c ${obs.hba1c.toFixed(1)}%`)
  }
  if (obs.lvef != null) {
    parts.push(`LVEF ${obs.lvef}%`)
  }
  if (obs.totalChol != null) {
    parts.push(`Chol ${obs.totalChol} mg/dL`)
  }
  if (obs.smoker) {
    parts.push('smoker')
  }
  // Cap at 4 fields; the most specific clinical context
  return parts.slice(0, 4).join(' · ')
}

export function PatientReport({ patient, flags }: PatientReportProps) {
  const sorted = [...flags].sort(
    (a, b) => SEV_RANK[a.severity] - SEV_RANK[b.severity]
  )
  const obsLine = buildObsLine(patient)

  return (
    <div className="flex flex-col gap-8">
      {/* Back link */}
      <nav aria-label="Breadcrumb">
        <Link
          href="/cohort"
          className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          style={{ transitionTimingFunction: 'var(--ease-out)', transitionDuration: '150ms' }}
        >
          <ArrowLeftIcon className="size-3.5 shrink-0" aria-hidden="true" />
          Back to cohort worklist
        </Link>
      </nav>

      {/* Patient header */}
      <header className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-medium leading-tight tracking-tight text-foreground sm:text-5xl">
          {patient.name.split(' ')[0]}{' '}
          <em className="font-display italic text-primary">
            {patient.name.split(' ').slice(1).join(' ')}
          </em>
        </h1>

        <p
          className="font-mono text-sm text-muted-foreground"
          aria-label={`Patient details: age ${patient.age}, ${patient.sex}, ${patient.race.replace('_', ' ')}`}
        >
          <span>{patient.age}y</span>
          <span className="mx-1.5 opacity-40">·</span>
          <span>{patient.sex}</span>
          <span className="mx-1.5 opacity-40">·</span>
          <span>{patient.race.replace('_', ' ')}</span>
          {obsLine && (
            <>
              <span className="mx-1.5 opacity-40">·</span>
              <span>{obsLine}</span>
            </>
          )}
        </p>
      </header>

      {/* Summary line */}
      <div className="flex items-center gap-2">
        {flags.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No active guideline reversals. Reviewed against all 10 reversal modules.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            <span className="font-mono font-bold text-foreground">{flags.length}</span>
            {' '}active reversal {flags.length === 1 ? 'flag' : 'flags'}
          </p>
        )}
      </div>

      {/* Flag list */}
      {sorted.length > 0 && (
        <ol className="flex flex-col gap-5" aria-label="Active reversal flags">
          {sorted.map((flag) => (
            <li key={flag.moduleId}>
              <FlagCard patientId={patient.id} flag={flag} />
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
