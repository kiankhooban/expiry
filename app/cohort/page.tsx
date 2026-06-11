import { patients } from '@/data/cohort'
import { registry } from '@/lib/reversals/registry'
import { assessCohort } from '@/lib/reversals/engine'
import { summarizeCohort } from '@/lib/cohort-summary'
import { CohortDashboard } from '@/components/CohortDashboard'

export default function CohortPage() {
  const summary = summarizeCohort(assessCohort(patients, registry))

  return (
    <main className="min-h-[100dvh]">
      <CohortDashboard summary={summary} />
    </main>
  )
}
