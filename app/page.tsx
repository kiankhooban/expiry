import { registry } from '@/lib/reversals/registry'
import { discover } from '@/lib/radar'
import type { CandidateModule } from '@/lib/radar'
import { RadarPanel } from '@/components/RadarPanel'

export default async function Home() {
  const candidates: CandidateModule[] = await Promise.all(
    registry.map((m) => discover(m.id))
  )

  return (
    <main className="min-h-[100dvh]">
      <RadarPanel candidates={candidates} />
    </main>
  )
}
