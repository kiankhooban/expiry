'use client'

import { useState, useId } from 'react'
import { SparklesIcon } from 'lucide-react'
import { SeverityBadge } from '@/components/SeverityBadge'
import { EvidenceTimeline } from '@/components/EvidenceTimeline'
import type { Flag, Severity } from '@/lib/reversals/types'
import { cn } from '@/lib/utils'

type ExplainState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; rationale: string; activity: { label: string; detail?: string }[]; sources: string[]; source: 'mock' | 'live' | 'fallback' }
  | { status: 'error' }

interface FlagCardProps {
  patientId: string
  flag: Flag
}

// Left accent border color by severity
const SEVERITY_ACCENT: Record<Severity, string> = {
  critical: 'border-l-sev-critical',
  high: 'border-l-sev-high',
  moderate: 'border-l-border',
}

export function FlagCard({ patientId, flag }: FlagCardProps) {
  const [explain, setExplain] = useState<ExplainState>({ status: 'idle' })
  const resultId = useId()
  const isExpanded = explain.status === 'success' || explain.status === 'error'

  async function handleExplain() {
    // Guard against a concurrent fetch (rapid double-click during loading).
    if (explain.status === 'loading') return
    setExplain({ status: 'loading' })
    try {
      const res = await fetch('/api/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientId, moduleId: flag.moduleId }),
      })
      if (!res.ok) {
        setExplain({ status: 'error' })
        return
      }
      const data = await res.json() as {
        rationale: string
        activity: { label: string; detail?: string }[]
        sources: string[]
        source: 'mock' | 'live' | 'fallback'
      }
      setExplain({ status: 'success', ...data })
    } catch {
      setExplain({ status: 'error' })
    }
  }

  function handleRetry() {
    setExplain({ status: 'idle' })
  }

  return (
    <article
      className={cn(
        'relative flex flex-col gap-4 rounded-[18px] border bg-card p-5',
        'border-l-4',
        SEVERITY_ACCENT[flag.severity],
        'shadow-[0_2px_12px_-2px_oklch(from_var(--primary)_l_c_h_/_0.10),0_1px_3px_oklch(0_0_0_/_0.06)]',
      )}
    >
      {/* Top row: domain + severity */}
      <div className="flex items-start justify-between gap-2">
        <span className="text-[0.7rem] font-semibold uppercase tracking-widest text-muted-foreground">
          {flag.domain}
        </span>
        <SeverityBadge severity={flag.severity} />
      </div>

      {/* Title */}
      <h2 className="font-display text-xl font-medium leading-snug text-foreground">
        {flag.title}
      </h2>

      {/* Why flagged */}
      <div className="rounded-lg bg-muted/50 px-3 py-2.5">
        <p className="text-[0.68rem] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
          Why flagged
        </p>
        <p className="text-[0.8rem] leading-relaxed text-foreground/80">
          {flag.reason}
        </p>
      </div>

      {/* Evidence timeline */}
      <EvidenceTimeline flag={flag} />

      {/* Explain section */}
      <div className="flex flex-col gap-3 pt-1">
        <button
          type="button"
          disabled={explain.status === 'loading'}
          aria-expanded={isExpanded}
          aria-controls={resultId}
          onClick={handleExplain}
          className={cn(
            'inline-flex w-fit items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[0.75rem] font-medium',
            'transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1',
            'active:scale-[0.97]',
            explain.status === 'loading'
              ? 'cursor-not-allowed border-primary/20 bg-primary/5 text-primary/50'
              : 'border-primary/30 bg-primary/8 text-primary hover:border-primary/50 hover:bg-primary/12'
          )}
          style={{ transitionTimingFunction: 'var(--ease-out)' }}
        >
          <SparklesIcon
            className={cn(
              'size-3 shrink-0',
              explain.status === 'loading' && 'motion-safe:animate-pulse'
            )}
            aria-hidden="true"
          />
          {explain.status === 'loading'
            ? 'Generating explanation…'
            : explain.status === 'success'
              ? 'Regenerate explanation'
              : 'Explain this flag'}
        </button>

        {/* Loading skeleton */}
        {explain.status === 'loading' && (
          <div
            role="status"
            aria-label="Loading explanation"
            className="flex flex-col gap-2 rounded-xl border border-primary/15 bg-primary/4 px-4 py-3"
          >
            <div className="h-2.5 w-3/4 animate-pulse rounded-full bg-primary/15" />
            <div className="h-2.5 w-full animate-pulse rounded-full bg-primary/10" />
            <div className="h-2.5 w-5/6 animate-pulse rounded-full bg-primary/10" />
          </div>
        )}

        {/* Result region: announced to screen readers */}
        <div
          id={resultId}
          aria-live="polite"
          aria-atomic="false"
          className={cn(
            explain.status === 'success' || explain.status === 'error'
              ? 'block'
              : 'sr-only'
          )}
        >
          {explain.status === 'success' && (
            <div className="flex flex-col gap-4 rounded-xl border border-primary/15 bg-primary/4 px-4 py-4 motion-safe:animate-[fadeSlideIn_220ms_var(--ease-out)_both]">
              {/* Source tag */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[0.62rem] font-semibold uppercase tracking-wider text-muted-foreground">
                  AI Rationale
                </span>
                <span className="rounded-full border border-border bg-card px-2 py-0.5 font-mono text-[0.6rem] text-muted-foreground/60">
                  {explain.source === 'fallback' ? 'offline' : explain.source}
                </span>
              </div>

              {/* Rationale paragraph */}
              <p className="text-[0.8rem] leading-relaxed text-foreground/85">
                {explain.rationale}
              </p>

              {/* Reasoning trace */}
              {explain.activity.length > 0 && (
                <div className="flex flex-col gap-1">
                  <p className="text-[0.62rem] font-semibold uppercase tracking-wider text-muted-foreground mb-0.5">
                    Reasoning trace
                  </p>
                  <ol className="flex flex-col gap-1.5">
                    {explain.activity.map((step, i) => (
                      <li key={i} className="flex gap-2 text-[0.72rem] leading-snug">
                        <span className="font-mono text-[0.62rem] text-muted-foreground/50 shrink-0 mt-px">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="text-foreground/70">
                          <span className="font-medium text-foreground/85">{step.label}</span>
                          {step.detail && (
                            <span className="ml-1 text-muted-foreground">{step.detail}</span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Sources */}
              {explain.sources.length > 0 && (
                <div className="flex flex-col gap-1">
                  <p className="text-[0.62rem] font-semibold uppercase tracking-wider text-muted-foreground mb-0.5">
                    Sources
                  </p>
                  <ul className="flex flex-col gap-0.5">
                    {explain.sources.map((src) => (
                      <li key={src}>
                        <a
                          href={src}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block truncate text-[0.65rem] text-primary/70 underline-offset-2 hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 rounded-sm"
                        >
                          {src}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {explain.status === 'error' && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/50 px-4 py-3">
              <p className="text-[0.78rem] text-muted-foreground">
                Could not generate an explanation right now.
              </p>
              <button
                type="button"
                onClick={handleRetry}
                className="shrink-0 rounded-full border border-border px-3 py-1 text-[0.72rem] font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 active:scale-[0.97]"
                style={{ transitionTimingFunction: 'var(--ease-out)', transitionDuration: '150ms' }}
              >
                Try again
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}
