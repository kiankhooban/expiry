import type { Flag } from '@/lib/reversals/types'

interface EvidenceTimelineProps {
  flag: Flag
}

// One node in the timeline
function TimelineNode({
  year,
  label,
  detail,
  accent,
  isLast,
}: {
  year: number | null
  label: string
  detail: string
  accent?: boolean
  isLast?: boolean
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center">
      {/* Dot + connecting line row */}
      <div className="relative flex w-full items-center">
        {/* Left connector */}
        <div
          className={`h-px flex-1 ${accent ? 'bg-primary/50' : 'bg-border'}`}
          aria-hidden="true"
        />
        {/* Dot */}
        <div
          className={`relative z-10 shrink-0 rounded-full border-2 ${
            accent
              ? 'size-3.5 border-primary bg-primary'
              : 'size-2.5 border-border bg-card'
          }`}
          aria-hidden="true"
        />
        {/* Right connector (hidden on last node) */}
        <div
          className={`h-px flex-1 ${isLast ? 'invisible' : accent ? 'bg-primary/50' : 'bg-border'}`}
          aria-hidden="true"
        />
      </div>

      {/* Year */}
      {year != null && (
        <span
          className={`font-mono text-[0.65rem] font-bold leading-none ${
            accent ? 'text-primary' : 'text-muted-foreground'
          }`}
        >
          {year}
        </span>
      )}

      {/* Label */}
      <span
        className={`text-[0.62rem] font-semibold uppercase tracking-wider leading-tight ${
          accent ? 'text-primary' : 'text-muted-foreground/70'
        }`}
      >
        {label}
      </span>

      {/* Detail text */}
      <p className="text-[0.68rem] leading-snug text-foreground/70 max-w-[7rem]">
        {detail}
      </p>
    </div>
  )
}

export function EvidenceTimeline({ flag }: EvidenceTimelineProps) {
  return (
    <section
      aria-label="Evidence timeline"
      className="mt-1 rounded-xl border border-border bg-muted/40 px-3 py-4"
    >
      {/* Desktop: horizontal 4-node layout */}
      <div className="hidden sm:flex items-start gap-0">
        <TimelineNode
          year={flag.supersededYear}
          label="Prior guidance"
          detail={flag.oldRecommendation.length > 60
            ? flag.oldRecommendation.slice(0, 57) + '…'
            : flag.oldRecommendation}
        />
        <TimelineNode
          year={flag.pivotalTrial.year}
          label={flag.pivotalTrial.name}
          detail={flag.pivotalTrial.keyStat}
          accent
        />
        <TimelineNode
          year={flag.currentYear}
          label="Reversal"
          detail="Guidelines updated"
        />
        <TimelineNode
          year={null}
          label="Current"
          detail={flag.currentRecommendation.length > 60
            ? flag.currentRecommendation.slice(0, 57) + '…'
            : flag.currentRecommendation}
          isLast
        />
      </div>

      {/* Mobile: vertical stacked layout */}
      <ol className="flex flex-col gap-4 sm:hidden" aria-label="Evidence timeline steps">
        <MobileNode
          year={flag.supersededYear}
          label="Prior guidance"
          detail={flag.oldRecommendation}
          isFirst
        />
        <MobileNode
          year={flag.pivotalTrial.year}
          label={flag.pivotalTrial.name}
          detail={flag.pivotalTrial.keyStat}
          accent
        />
        <MobileNode
          year={flag.currentYear}
          label="Reversal"
          detail="Guidelines updated"
        />
        <MobileNode
          year={null}
          label="Current recommendation"
          detail={flag.currentRecommendation}
          isLast
        />
      </ol>
    </section>
  )
}

// Mobile vertical node
function MobileNode({
  year,
  label,
  detail,
  accent,
  isFirst,
  isLast,
}: {
  year: number | null
  label: string
  detail: string
  accent?: boolean
  isFirst?: boolean
  isLast?: boolean
}) {
  return (
    <li className="relative flex gap-3 pl-1">
      {/* Vertical connector + dot column */}
      <div className="flex flex-col items-center">
        {/* Top connector (hidden on first) */}
        <div
          className={`w-px flex-none ${isFirst ? 'invisible' : 'h-2 bg-border'}`}
          style={{ height: isFirst ? 0 : '8px' }}
          aria-hidden="true"
        />
        <div
          className={`shrink-0 rounded-full border-2 ${
            accent
              ? 'size-3.5 border-primary bg-primary'
              : 'size-2.5 border-border bg-card'
          }`}
          aria-hidden="true"
        />
        {/* Bottom connector (hidden on last) */}
        {!isLast && (
          <div className="mt-1 w-px flex-1 bg-border" style={{ minHeight: '24px' }} aria-hidden="true" />
        )}
      </div>

      {/* Content */}
      <div className="flex flex-col gap-0.5 pb-1">
        <div className="flex items-baseline gap-1.5">
          <span
            className={`text-[0.62rem] font-semibold uppercase tracking-wider ${
              accent ? 'text-primary' : 'text-muted-foreground/70'
            }`}
          >
            {label}
          </span>
          {year != null && (
            <span
              className={`font-mono text-[0.65rem] font-bold ${
                accent ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              {year}
            </span>
          )}
        </div>
        <p className="text-[0.72rem] leading-snug text-foreground/70">{detail}</p>
      </div>
    </li>
  )
}
