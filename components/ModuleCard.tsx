'use client'

import { useState } from 'react'
import { CheckIcon, ArrowRightIcon } from 'lucide-react'
import { SeverityBadge } from '@/components/SeverityBadge'
import type { CandidateModule } from '@/lib/radar'
import { cn } from '@/lib/utils'

interface ModuleCardProps {
  candidate: CandidateModule
  style?: React.CSSProperties
}

export function ModuleCard({ candidate, style }: ModuleCardProps) {
  const [confirmed, setConfirmed] = useState(false)

  return (
    <article
      className={cn(
        'relative flex flex-col gap-4 rounded-[18px] border bg-card p-5',
        'shadow-[0_2px_12px_-2px_oklch(from_var(--primary)_l_c_h_/_0.10),0_1px_3px_oklch(0_0_0_/_0.06)]',
        'transition-[border-color,box-shadow] duration-200',
        confirmed
          ? 'border-primary/35 shadow-[0_2px_16px_-2px_oklch(from_var(--primary)_l_c_h_/_0.18),0_1px_3px_oklch(0_0_0_/_0.06)]'
          : 'border-border'
      )}
      style={style}
    >
      {/* Top row: domain + severity */}
      <div className="flex items-start justify-between gap-2">
        <span className="text-[0.7rem] font-semibold uppercase tracking-widest text-muted-foreground">
          {candidate.domain}
        </span>
        <SeverityBadge severity={candidate.severity} />
      </div>

      {/* Title */}
      <h2 className="text-[0.95rem] font-semibold leading-snug text-foreground">
        {candidate.title}
      </h2>

      {/* Old -> Current recommendation contrast */}
      <div className="flex flex-col gap-2 rounded-lg bg-muted/60 px-3 py-2.5">
        <div className="flex gap-2">
          <span className="mt-0.5 shrink-0 text-[0.65rem] font-semibold uppercase tracking-wider text-muted-foreground w-7">
            Was
          </span>
          <p className="text-[0.78rem] leading-relaxed text-foreground/70 line-through decoration-foreground/30">
            {candidate.oldRecommendation}
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-muted-foreground/50">
          <ArrowRightIcon className="size-3 shrink-0" aria-hidden="true" />
        </div>
        <div className="flex gap-2">
          <span className="mt-0.5 shrink-0 text-[0.65rem] font-semibold uppercase tracking-wider text-primary w-7">
            Now
          </span>
          <p className="text-[0.78rem] font-medium leading-relaxed text-foreground">
            {candidate.currentRecommendation}
          </p>
        </div>
      </div>

      {/* Pivotal trial */}
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[0.72rem] font-semibold text-foreground">
            {candidate.pivotalTrial.name}
          </span>
          <span
            className="font-mono text-[0.72rem] text-muted-foreground"
            aria-label={`Published ${candidate.pivotalTrial.year}`}
          >
            {candidate.pivotalTrial.year}
          </span>
        </div>
        <p className="text-[0.72rem] leading-relaxed text-muted-foreground">
          {candidate.pivotalTrial.keyStat}
        </p>
      </div>

      {/* Sources */}
      {candidate.sources.length > 0 && (
        <ul className="flex flex-col gap-0.5" aria-label="Sources">
          {candidate.sources.map((src) => (
            <li key={src}>
              <a
                href={src}
                target="_blank"
                rel="noopener noreferrer"
                className="block truncate text-[0.65rem] text-muted-foreground/70 underline-offset-2 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 rounded-sm"
              >
                {src}
              </a>
            </li>
          ))}
        </ul>
      )}

      {/* Confirm toggle */}
      <div className="mt-auto pt-1">
        <button
          type="button"
          aria-pressed={confirmed}
          onClick={() => setConfirmed((v) => !v)}
          className={cn(
            'flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.72rem] font-medium',
            'transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
            'active:scale-[0.97]',
            confirmed
              ? 'border-primary/40 bg-primary/8 text-primary'
              : 'border-border bg-background text-muted-foreground hover:border-primary/30 hover:text-foreground'
          )}
        >
          <CheckIcon
            className={cn(
              'size-3',
              confirmed ? 'text-primary' : 'text-muted-foreground/50'
            )}
            aria-hidden="true"
          />
          {confirmed ? 'Confirmed' : 'Confirm reversal'}
        </button>
      </div>
    </article>
  )
}
