import { ShieldAlertIcon } from 'lucide-react'

export function SafetyBanner() {
  return (
    <div
      role="note"
      aria-label="Safety disclaimer"
      className="flex items-center justify-center gap-2 border-b border-amber-100/70 bg-amber-50 px-4 py-2 text-xs text-amber-800"
    >
      <ShieldAlertIcon className="size-3.5 shrink-0" aria-hidden="true" />
      <span>
        <strong className="font-semibold">Decision support only.</strong> Not medical advice.
        Consult a licensed clinician before initiating or changing therapy.
      </span>
    </div>
  )
}
