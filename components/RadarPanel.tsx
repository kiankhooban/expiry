'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { UsersIcon, RotateCcwIcon } from 'lucide-react'
import { ModuleCard } from '@/components/ModuleCard'
import type { CandidateModule } from '@/lib/radar'

interface RadarPanelProps {
  candidates: CandidateModule[]
}

export function RadarPanel({ candidates }: RadarPanelProps) {
  // Read the motion preference synchronously on the client so reduced-motion
  // users never see a frame of opacity:0 before an effect corrects it.
  const [reducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
  const [revealed, setRevealed] = useState(false)
  const [scanKey, setScanKey] = useState(0)

  useEffect(() => {
    const id = requestAnimationFrame(() => setRevealed(true))
    return () => cancelAnimationFrame(id)
  }, [])

  function handleRescan() {
    setRevealed(false)
    setScanKey((k) => k + 1)
    requestAnimationFrame(() => requestAnimationFrame(() => setRevealed(true)))
  }

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
      {/* Hero */}
      <section
        aria-labelledby="radar-headline"
        className="mb-14 flex flex-col items-start gap-5 sm:gap-6"
      >
        <h1
          id="radar-headline"
          className="font-display max-w-2xl text-4xl font-medium leading-tight tracking-tight text-foreground sm:text-5xl"
        >
          Medicine changes its mind.{' '}
          <em className="font-display italic text-primary">
            Expiry catches it.
          </em>
        </h1>

        <p className="max-w-md text-base text-muted-foreground">
          Ten treatments once standard of care, reversed by pivotal trials. Now in one place.
        </p>

        {/* Status chip + CTA row */}
        <div className="flex flex-wrap items-center gap-3">
          <span
            className="glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm text-foreground"
            aria-live="polite"
          >
            <span className="font-mono text-primary">
              {candidates.length} / 10
            </span>
            <span className="text-muted-foreground">known reversals re-discovered</span>
          </span>

          <Link
            href="/cohort"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors duration-150 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.97]"
          >
            <UsersIcon className="size-4" aria-hidden="true" />
            Scan a patient cohort
          </Link>
        </div>
      </section>

      {/* Module grid */}
      <section aria-label="Reversal modules">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {candidates.map((candidate, i) => (
            <ModuleCard
              key={`${scanKey}-${candidate.id}`}
              candidate={candidate}
              style={
                reducedMotion
                  ? undefined
                  : {
                      opacity: revealed ? 1 : 0,
                      transform: revealed ? 'translateY(0)' : 'translateY(8px)',
                      transition: revealed
                        ? `opacity 260ms var(--ease-out) ${i * 45}ms, transform 260ms var(--ease-out) ${i * 45}ms`
                        : 'none',
                    }
              }
            />
          ))}
        </div>

        {/* Re-scan affordance */}
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={handleRescan}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-xs font-medium text-muted-foreground shadow-sm transition-colors duration-150 hover:border-primary/30 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-[0.97]"
          >
            <RotateCcwIcon className="size-3" aria-hidden="true" />
            Re-scan
          </button>
        </div>
      </section>
    </div>
  )
}
