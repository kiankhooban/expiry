'use client'

import type { Dispatch, SetStateAction } from 'react'
import type { Patient, PatientConditions, PatientMedications, PatientOrders } from '@/lib/reversals/types'
import { Toggle } from '@/components/patient-lab/Toggle'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

const CONDITION_FIELDS: { key: keyof PatientConditions; label: string }[] = [
  { key: 'priorMI', label: 'Prior MI' },
  { key: 'ischemicStroke', label: 'Ischemic stroke' },
  { key: 'angina', label: 'Angina' },
  { key: 'revascularization', label: 'Revascularization' },
  { key: 'heartFailure', label: 'Heart failure' },
  { key: 'ckd', label: 'Chronic kidney disease' },
  { key: 'type2Diabetes', label: 'Type 2 diabetes' },
  { key: 'stableCAD', label: 'Stable CAD' },
  { key: 'kneeOA', label: 'Knee osteoarthritis' },
  { key: 'degenerativeMeniscalTear', label: 'Degenerative meniscal tear' },
  { key: 'renalArteryStenosis', label: 'Renal artery stenosis' },
  { key: 'hysterectomy', label: 'Hysterectomy' },
  { key: 'menopausal', label: 'Menopausal' },
  { key: 'vasomotorSymptoms', label: 'Vasomotor symptoms' },
]

type BooleanMedKey = Exclude<keyof PatientMedications, 'antihypertensiveCount'>

const MEDICATION_TOGGLES: { key: BooleanMedKey; label: string }[] = [
  { key: 'aspirin', label: 'Aspirin' },
  { key: 'anticoagulantOrNsaid', label: 'Anticoagulant or NSAID' },
  { key: 'insulinOrSulfonylurea', label: 'Insulin or sulfonylurea' },
  { key: 'systemicHRT', label: 'Systemic HRT' },
  { key: 'class1C', label: 'Class 1C antiarrhythmic' },
  { key: 'betaBlockerChronic', label: 'Chronic beta blocker' },
]

const ORDER_FIELDS: { key: keyof PatientOrders; label: string }[] = [
  { key: 'pendingPSAScreen', label: 'Pending PSA screen' },
  { key: 'scheduledNoncardiacSurgery', label: 'Scheduled noncardiac surgery' },
  { key: 'betaBlockerNaive', label: 'Beta-blocker naive' },
  { key: 'electivePCIReferralStableCAD', label: 'Elective PCI referral (stable CAD)' },
  { key: 'renalStentReferral', label: 'Renal stent referral' },
  { key: 'oxygenOrderInMI', label: 'Oxygen order in MI' },
]

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[0.7rem] font-semibold uppercase tracking-widest text-muted-foreground">
        {title}
      </h2>
      {children}
    </section>
  )
}

function NumberField({
  label,
  value,
  onChange,
  nullable = false,
}: {
  label: string
  value: number | null
  onChange: (v: number | null) => void
  nullable?: boolean
}) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <Input
        type="number"
        value={value ?? ''}
        onChange={(e) => {
          const raw = e.target.value
          if (raw === '') {
            onChange(nullable ? null : 0)
          } else {
            onChange(Number(raw))
          }
        }}
      />
    </label>
  )
}

export function PatientForm({
  patient,
  setPatient,
}: {
  patient: Patient
  setPatient: Dispatch<SetStateAction<Patient>>
}) {
  const setCond = (k: keyof PatientConditions, v: boolean) =>
    setPatient((prev) => ({ ...prev, conditions: { ...prev.conditions, [k]: v } }))
  const setMed = (k: BooleanMedKey, v: boolean) =>
    setPatient((prev) => ({ ...prev, medications: { ...prev.medications, [k]: v } }))
  const setOrder = (k: keyof PatientOrders, v: boolean) =>
    setPatient((prev) => ({ ...prev, orders: { ...prev.orders, [k]: v } }))

  return (
    <div className="flex flex-col gap-7">
      {/* Demographics */}
      <Section title="Demographics">
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Name</span>
            <Input
              type="text"
              value={patient.name}
              onChange={(e) => setPatient((prev) => ({ ...prev, name: e.target.value }))}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Age</span>
            <Input
              type="number"
              value={patient.age}
              onChange={(e) => {
                const raw = e.target.value
                setPatient((prev) => ({ ...prev, age: raw === '' ? 0 : Number(raw) }))
              }}
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Sex</span>
            <select
              value={patient.sex}
              onChange={(e) => setPatient((prev) => ({ ...prev, sex: e.target.value as Patient['sex'] }))}
              className={cn(
                'h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1'
              )}
            >
              <option value="male">male</option>
              <option value="female">female</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="text-xs font-medium text-muted-foreground">Race</span>
            <select
              value={patient.race}
              onChange={(e) => setPatient((prev) => ({ ...prev, race: e.target.value as Patient['race'] }))}
              className={cn(
                'h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1'
              )}
            >
              <option value="white">white</option>
              <option value="african_american">african american</option>
              <option value="other">other</option>
            </select>
          </label>
        </div>
      </Section>

      {/* Conditions */}
      <Section title="Conditions">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {CONDITION_FIELDS.map((f) => (
            <Toggle
              key={f.key}
              label={f.label}
              checked={patient.conditions[f.key]}
              onChange={(v) => setCond(f.key, v)}
            />
          ))}
        </div>
      </Section>

      {/* Medications */}
      <Section title="Medications">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {MEDICATION_TOGGLES.map((f) => (
            <Toggle
              key={f.key}
              label={f.label}
              checked={patient.medications[f.key]}
              onChange={(v) => setMed(f.key, v)}
            />
          ))}
        </div>
        <NumberField
          label="Antihypertensive count"
          value={patient.medications.antihypertensiveCount}
          onChange={(v) =>
            setPatient((prev) => ({
              ...prev,
              medications: { ...prev.medications, antihypertensiveCount: v ?? 0 },
            }))
          }
        />
      </Section>

      {/* Observations */}
      <Section title="Observations">
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="ASCVD risk %"
            value={patient.observations.ascvdRiskPct}
            onChange={(v) =>
              setPatient((prev) => ({ ...prev, observations: { ...prev.observations, ascvdRiskPct: v ?? 0 } }))
            }
          />
          <NumberField label="HbA1c %" nullable value={patient.observations.hba1c}
            onChange={(v) => setPatient((prev) => ({ ...prev, observations: { ...prev.observations, hba1c: v } }))} />
          <NumberField label="LVEF %" nullable value={patient.observations.lvef}
            onChange={(v) => setPatient((prev) => ({ ...prev, observations: { ...prev.observations, lvef: v } }))} />
          <NumberField label="O2 sat %" nullable value={patient.observations.o2sat}
            onChange={(v) => setPatient((prev) => ({ ...prev, observations: { ...prev.observations, o2sat: v } }))} />
          <NumberField label="Systolic BP" nullable value={patient.observations.systolicBP}
            onChange={(v) => setPatient((prev) => ({ ...prev, observations: { ...prev.observations, systolicBP: v } }))} />
          <NumberField label="Total cholesterol" nullable value={patient.observations.totalChol}
            onChange={(v) => setPatient((prev) => ({ ...prev, observations: { ...prev.observations, totalChol: v } }))} />
          <NumberField label="HDL" nullable value={patient.observations.hdl}
            onChange={(v) => setPatient((prev) => ({ ...prev, observations: { ...prev.observations, hdl: v } }))} />
          <NumberField label="Kellgren-Lawrence grade" nullable value={patient.observations.kellgrenLawrenceGrade}
            onChange={(v) => setPatient((prev) => ({ ...prev, observations: { ...prev.observations, kellgrenLawrenceGrade: v } }))} />
        </div>
        <Toggle
          label="Smoker"
          checked={patient.observations.smoker}
          onChange={(v) => setPatient((prev) => ({ ...prev, observations: { ...prev.observations, smoker: v } }))}
        />
      </Section>

      {/* Orders */}
      <Section title="Orders">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {ORDER_FIELDS.map((f) => (
            <Toggle
              key={f.key}
              label={f.label}
              checked={patient.orders[f.key]}
              onChange={(v) => setOrder(f.key, v)}
            />
          ))}
        </div>
      </Section>
    </div>
  )
}
