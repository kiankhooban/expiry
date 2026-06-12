'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { SeverityBadge } from '@/components/SeverityBadge'
import type { CohortSummary, CohortRow } from '@/lib/cohort-summary'
import type { Severity } from '@/lib/reversals/types'
import { cn } from '@/lib/utils'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type SeverityFilter = 'all' | Severity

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

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function MetricCard({
  value,
  label,
  emphasis,
}: {
  value: number | string
  label: string
  emphasis?: boolean
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-1 rounded-[18px] border bg-card px-5 py-4',
        'shadow-[0_2px_12px_-2px_oklch(from_var(--primary)_l_c_h_/_0.10),0_1px_3px_oklch(0_0_0_/_0.06)]',
        emphasis && 'border-primary/25'
      )}
    >
      <span
        className={cn(
          'font-mono text-3xl font-bold leading-none tracking-tight',
          emphasis ? 'text-primary' : 'text-foreground'
        )}
        aria-label={`${value} ${label}`}
      >
        {value}
      </span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  )
}

const SEVERITY_OPTIONS: { value: SeverityFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'moderate', label: 'Moderate' },
]

function SeverityPills({
  value,
  onChange,
}: {
  value: SeverityFilter
  onChange: (v: SeverityFilter) => void
}) {
  return (
    <div
      role="group"
      aria-label="Filter by severity"
      className="flex flex-wrap items-center gap-1"
    >
      {SEVERITY_OPTIONS.map((opt) => (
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

function DomainChips({ domains }: { domains: string[] }) {
  const MAX = 3
  const visible = domains.slice(0, MAX)
  const overflow = domains.length - MAX
  return (
    <span className="flex flex-wrap items-center gap-1">
      {visible.map((d) => (
        <span
          key={d}
          className="rounded-full border border-border bg-muted/60 px-2 py-0.5 font-mono text-[0.65rem] text-muted-foreground"
        >
          {d}
        </span>
      ))}
      {overflow > 0 && (
        <span className="text-[0.65rem] text-muted-foreground">+{overflow}</span>
      )}
    </span>
  )
}

function EmptyState({ filtered }: { filtered: boolean }) {
  return (
    <tr>
      <td colSpan={4}>
        <div className="flex flex-col items-center gap-2 py-14 text-center">
          <span className="font-mono text-2xl text-muted-foreground/40">0</span>
          <p className="text-sm text-muted-foreground">
            {filtered
              ? 'No patients match the current filters.'
              : 'No patients in this cohort.'}
          </p>
          {filtered && (
            <p className="text-xs text-muted-foreground/60">Try a different status, severity, or domain.</p>
          )}
        </div>
      </td>
    </tr>
  )
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function CohortDashboard({ summary }: { summary: CohortSummary }) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>('all')
  const [domainFilter, setDomainFilter] = useState<string>('all')

  const clearPatients = summary.totalPatients - summary.flaggedPatients

  // Derive distinct domains from rows for the domain dropdown.
  const allDomains = useMemo(() => {
    const set = new Set<string>()
    for (const row of summary.rows) {
      for (const d of row.domains) set.add(d)
    }
    return Array.from(set).sort()
  }, [summary.rows])

  // Filter semantics:
  //   Status: patient passes if their status matches or filter is 'all'.
  //   Severity: patient passes if ANY of their flags has that severity level.
  //   Domain: patient passes if their domains list includes the selected domain.
  //   All filters compose (AND).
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

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">

      {/* Header block */}
      <section aria-labelledby="cohort-headline" className="mb-10 flex flex-col gap-3">
        <h1
          id="cohort-headline"
          className="font-display text-4xl font-medium leading-tight tracking-tight text-foreground sm:text-5xl"
        >
          Cohort{' '}
          <em className="font-display italic text-primary">worklist</em>
        </h1>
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
      </section>

      {/* Metric cards */}
      <section
        aria-label="Summary metrics"
        className="mb-10 grid grid-cols-2 gap-3 sm:grid-cols-4"
      >
        <MetricCard value={summary.totalPatients} label="patients scanned" />
        <MetricCard
          value={summary.flaggedPatients}
          label="flagged"
          emphasis
        />
        <MetricCard
          value={summary.severityCounts.critical}
          label="critical flags"
        />
        <MetricCard value={summary.totalFlags} label="total reversals" />
      </section>

      {/* Filters */}
      <section aria-label="Worklist filters" className="mb-5 flex flex-wrap items-center gap-4">
        <StatusPills value={statusFilter} onChange={setStatusFilter} />

        <SeverityPills value={severityFilter} onChange={setSeverityFilter} />

        <div className="flex items-center gap-2">
          <label
            htmlFor="domain-filter"
            className="text-xs font-medium text-muted-foreground"
          >
            Domain
          </label>
          <select
            id="domain-filter"
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            className={cn(
              'rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-foreground',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
              'hover:border-primary/30 transition-colors',
              domainFilter !== 'all' && 'border-primary/25 text-primary'
            )}
            style={{ transitionTimingFunction: 'var(--ease-out)', transitionDuration: '160ms' }}
          >
            <option value="all">All domains</option>
            {allDomains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {/* Live match count */}
        <span
          aria-live="polite"
          aria-atomic="true"
          className="ml-auto font-mono text-xs text-muted-foreground"
        >
          {filtered.length} patient{filtered.length !== 1 ? 's' : ''}
        </span>
      </section>

      {/* Worklist table */}
      <section aria-label="Patient worklist">
        <div className="overflow-hidden rounded-[18px] border border-border bg-card shadow-[0_2px_12px_-2px_oklch(from_var(--primary)_l_c_h_/_0.10),0_1px_3px_oklch(0_0_0_/_0.06)]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] table-fixed border-collapse text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th
                  scope="col"
                  className="w-[28%] px-5 py-3 text-left text-[0.7rem] font-semibold uppercase tracking-widest text-muted-foreground"
                >
                  Patient
                </th>
                <th
                  scope="col"
                  className="w-[14%] px-4 py-3 text-left text-[0.7rem] font-semibold uppercase tracking-widest text-muted-foreground"
                >
                  Severity
                </th>
                <th
                  scope="col"
                  className="w-[14%] px-4 py-3 text-left text-[0.7rem] font-semibold uppercase tracking-widest text-muted-foreground"
                >
                  Flags
                </th>
                <th
                  scope="col"
                  className="w-[44%] px-4 py-3 text-left text-[0.7rem] font-semibold uppercase tracking-widest text-muted-foreground"
                >
                  Domains
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.length === 0 ? (
                <EmptyState filtered={isFiltered} />
              ) : (
                filtered.map((row, i) => (
                  <WorklistRow key={row.patientId} row={row} index={i} />
                ))
              )}
            </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Worklist row (separate component to keep JSX readable)
// ---------------------------------------------------------------------------

function WorklistRow({ row, index }: { row: CohortRow; index: number }) {
  // Stagger: each row fades in with a small delay. Respects prefers-reduced-motion
  // via the CSS class; we set the delay inline so it is only defined once per row.
  const staggerDelay = `${Math.min(index * 30, 300)}ms`

  return (
    <tr
      className={cn(
        'group relative transition-[background-color,transform] duration-200',
        'hover:bg-accent/40 focus-within:bg-accent/40',
        'motion-safe:animate-[fadeSlideIn_220ms_var(--ease-out)_both]',
        row.status === 'clear' && 'opacity-70'
      )}
      style={{
        animationDelay: staggerDelay,
      }}
    >
      {/* Patient name + age/sex. The entire row is navigable via the Link. */}
      <td className="px-5 py-3.5">
        <Link
          href={`/patient/${row.patientId}`}
          className={cn(
            'block font-medium text-foreground',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 rounded-sm',
            'group-hover:-translate-y-[1px] transition-transform duration-200',
            // Extend click target to the full row via a pseudo-element stretch
            'after:absolute after:inset-0 after:content-[""]'
          )}
          style={{ transitionTimingFunction: 'var(--ease-out)' }}
        >
          {row.name}
        </Link>
        <span className="mt-0.5 block font-mono text-xs text-muted-foreground">
          {row.age}y {row.sex}
        </span>
      </td>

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
    </tr>
  )
}
