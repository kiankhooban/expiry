import type { Severity } from '@/lib/reversals/types'
import { cn } from '@/lib/utils'

interface SeverityBadgeProps {
  severity: Severity
  className?: string
}

const SEVERITY_STYLES: Record<Severity, string> = {
  critical:
    'bg-sev-critical text-sev-critical-foreground',
  high:
    'bg-sev-high text-sev-high-foreground',
  moderate:
    'bg-sev-moderate text-sev-moderate-foreground',
}

const SEVERITY_LABELS: Record<Severity, string> = {
  critical: 'Critical',
  high: 'High',
  moderate: 'Moderate',
}

export function SeverityBadge({ severity, className }: SeverityBadgeProps) {
  return (
    <span
      aria-label={`Severity: ${severity}`}
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
        SEVERITY_STYLES[severity],
        className
      )}
    >
      {SEVERITY_LABELS[severity]}
    </span>
  )
}
