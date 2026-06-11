import { notFound } from 'next/navigation'
import { patients } from '@/data/cohort'
import { assessPatient } from '@/lib/reversals/engine'
import { registry } from '@/lib/reversals/registry'
import { PatientReport } from '@/components/PatientReport'

export default async function PatientPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const patient = patients.find((p) => p.id === id)
  if (!patient) notFound()

  const flags = assessPatient(patient, registry)

  return (
    <main className="min-h-[100dvh]">
      <div className="mx-auto max-w-5xl px-4 pb-20 pt-8 sm:px-6 lg:px-8">
        <PatientReport patient={patient} flags={flags} />
      </div>
    </main>
  )
}
