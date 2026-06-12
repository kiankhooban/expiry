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
