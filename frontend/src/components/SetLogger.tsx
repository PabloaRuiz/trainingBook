import { useEffect, useMemo, useState } from 'react'
import {
  cardioZones,
  findPreviousRecord,
  formatPreviousSet,
  isCardioExercise,
  previousSetFor,
} from '../local/history'
import type { CardioZone, Exercise, ExecutedSet, Planning, Week } from '../types'

type DraftSet = {
  id: string
  setNumber: number
  loadKg: string
  repetitions: string
  avgHeartRate: string
  effortPercent: string
  zone: CardioZone | ''
}

type Props = {
  planning: Planning
  plannings: Planning[]
  week: Week
  exercise: Exercise
  onSave: (exercise: Exercise, sets: ExecutedSet[], completed: boolean) => Promise<void>
}

export function SetLogger({ planning, plannings, week, exercise, onSave }: Props) {
  const cardio = isCardioExercise(exercise)
  const previous = useMemo(
    () => findPreviousRecord(plannings, planning.id, week.weekNumber, exercise.name),
    [plannings, planning.id, week.weekNumber, exercise.name],
  )
  const [rows, setRows] = useState<DraftSet[]>(() => draftRows(exercise))
  const [completed, setCompleted] = useState(Boolean(exercise.completed))
  const [status, setStatus] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setRows(draftRows(exercise))
    setCompleted(Boolean(exercise.completed))
  }, [exercise])

  const prescribed =
    exercise.prescription?.match(/\d+\s*[–-]\s*\d+/)?.[0] ||
    (exercise.repetitions != null ? String(exercise.repetitions) : '')
  const prescribedLoad = exercise.prescribedLoadKg ?? parseLoad(exercise.load)
  const previousSummary = formatPreviousSet(previousSetFor(previous, 1), cardio)

  async function persist(nextRows: DraftSet[], nextCompleted: boolean) {
    setSaving(true)
    setStatus('')
    try {
      await onSave(exercise, nextRows.map((row) => toExecutedSet(row, cardio)), nextCompleted)
      setStatus(cardio ? 'Cardio salvo neste aparelho.' : 'Pesos salvos neste aparelho.')
    } catch (reason) {
      setStatus(reason instanceof Error ? reason.message : 'Não foi possível salvar o registro.')
    } finally {
      setSaving(false)
    }
  }

  function updateRow(setNumber: number, field: keyof Omit<DraftSet, 'id' | 'setNumber'>, value: string) {
    setRows((current) => current.map((row) => (row.setNumber === setNumber ? { ...row, [field]: value } : row)))
    setStatus('')
  }

  return (
    <div className="set-logger">
      <p className="set-logger-prescription">
        {cardio
          ? `Prescrito: ${exercise.sets ?? '—'} ${exercise.sets === 1 ? 'bloco' : 'blocos'}`
          : `Prescrito: ${exercise.sets ?? '—'} séries${prescribed ? ` · ${prescribed} reps` : ''}${prescribedLoad != null ? ` · ${formatKg(prescribedLoad)}` : ''}`}
      </p>
      {previousSummary && <p className="set-logger-previous">{previousSummary}</p>}
      <div className="set-logger-rows">
        <div className={cardio ? 'set-log-head cardio' : 'set-log-head'} aria-hidden="true">
          <span>Série</span>
          {cardio ? (
            <>
              <span>FC média</span>
              <span>Esforço (%)</span>
            </>
          ) : (
            <>
              <span>Peso (kg)</span>
              <span>Reps</span>
            </>
          )}
        </div>
        {rows.map((row) => {
          const previousSet = previousSetFor(previous, row.setNumber)
          const previousLabel = formatPreviousSet(previousSet, cardio)
          const currentLoad = parseLoad(row.loadKg)
          const previousLoad = previousSet?.loadKg ?? null
          const dropped = !cardio && currentLoad != null && previousLoad != null && currentLoad + 0.05 < previousLoad
          return (
            <div className={dropped ? 'set-log-row dropped' : 'set-log-row'} key={row.id}>
              <span className="set-log-badge">{row.setNumber}</span>
              {cardio ? (
                <>
                  <input
                    inputMode="numeric"
                    aria-label={`FC média do ${exercise.name}, série ${row.setNumber}`}
                    value={row.avgHeartRate}
                    placeholder="bpm"
                    onChange={(event) => updateRow(row.setNumber, 'avgHeartRate', event.target.value)}
                  />
                  <input
                    inputMode="numeric"
                    aria-label={`Esforço do ${exercise.name}, série ${row.setNumber}`}
                    value={row.effortPercent}
                    placeholder="%"
                    onChange={(event) => updateRow(row.setNumber, 'effortPercent', event.target.value)}
                  />
                  <div className="zone-chips" role="group" aria-label={`Zona do ${exercise.name}, série ${row.setNumber}`}>
                    {cardioZones.map((zone) => (
                      <button
                        key={zone}
                        className={row.zone === zone ? 'zone-chip selected' : 'zone-chip'}
                        type="button"
                        aria-pressed={row.zone === zone}
                        onClick={() => updateRow(row.setNumber, 'zone', row.zone === zone ? '' : zone)}
                      >
                        {zone}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <input
                    inputMode="decimal"
                    aria-label={`Peso do ${exercise.name}, série ${row.setNumber}`}
                    value={row.loadKg}
                    placeholder="kg"
                    onChange={(event) => updateRow(row.setNumber, 'loadKg', event.target.value)}
                  />
                  <input
                    inputMode="numeric"
                    aria-label={`Repetições do ${exercise.name}, série ${row.setNumber}`}
                    value={row.repetitions}
                    placeholder="reps"
                    onChange={(event) => updateRow(row.setNumber, 'repetitions', event.target.value)}
                  />
                </>
              )}
              {previousLabel && previousLabel !== previousSummary ? (
                <p className="set-previous">{previousLabel}</p>
              ) : null}
              {dropped && previousLoad != null && (
                <p className="load-drop">Abaixo da semana passada ({formatKg(previousLoad)}).</p>
              )}
            </div>
          )
        })}
      </div>
      <div className="set-logger-actions">
        <button
          className={completed ? 'button success' : 'button secondary'}
          type="button"
          onClick={() => {
            const next = !completed
            setCompleted(next)
            void persist(rows, next)
          }}
        >
          {completed ? 'Exercício feito' : 'Marcar feito'}
        </button>
        <button className="button primary" type="button" disabled={saving} onClick={() => void persist(rows, completed)}>
          {saving ? 'Salvando...' : cardio ? 'Salvar cardio' : 'Salvar pesos'}
        </button>
      </div>
      {status && <p className="set-logger-status">{status}</p>}
    </div>
  )
}

export function recordedSetCount(exercise: Exercise) {
  const cardio = isCardioExercise(exercise)
  return (
    exercise.executedSets?.filter((set) =>
      cardio
        ? set.avgHeartRate != null || set.effortPercent != null || Boolean(set.zone)
        : set.loadKg !== null && set.repetitions !== null,
    ).length ?? 0
  )
}

export function prescribedSetCount(exercise: Exercise) {
  return Math.max(exercise.sets ?? 0, exercise.executedSets?.length ?? 0, 1)
}

function draftRows(exercise: Exercise): DraftSet[] {
  const existing = exercise.executedSets ?? []
  const count = Math.max(exercise.sets ?? 0, existing.length, 1)
  return Array.from({ length: count }, (_, index) => {
    const setNumber = index + 1
    const found = existing.find((set) => set.setNumber === setNumber)
    return {
      id: found?.id || `draft-${exercise.id}-${setNumber}`,
      setNumber,
      loadKg: found?.loadKg == null ? '' : String(found.loadKg),
      repetitions: found?.repetitions == null ? '' : String(found.repetitions),
      avgHeartRate: found?.avgHeartRate == null ? '' : String(found.avgHeartRate),
      effortPercent: found?.effortPercent == null ? '' : String(found.effortPercent),
      zone: found?.zone ?? '',
    }
  })
}

function toExecutedSet(row: DraftSet, cardio: boolean): ExecutedSet {
  return {
    id: row.id,
    setNumber: row.setNumber,
    loadKg: cardio ? null : parseLoad(row.loadKg),
    repetitions: cardio ? null : parseIntOrNull(row.repetitions),
    rpe: null,
    notes: null,
    avgHeartRate: cardio ? parseNumberOrNull(row.avgHeartRate) : null,
    effortPercent: cardio ? clampPercent(row.effortPercent) : null,
    zone: cardio && row.zone ? row.zone : null,
  }
}

function parseLoad(value: string | number | null | undefined) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (!value) return null
  const match = String(value).trim().match(/^(\d+(?:[.,]\d+)?)/)
  if (!match) return null
  const parsed = Number(match[1].replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : null
}

function parseIntOrNull(value: string) {
  if (!value.trim()) return null
  const parsed = Number(value.replace(',', '.'))
  return Number.isInteger(parsed) ? parsed : null
}

function parseNumberOrNull(value: string) {
  if (!value.trim()) return null
  const parsed = Number(value.replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : null
}

function clampPercent(value: string) {
  const parsed = parseNumberOrNull(value)
  if (parsed == null) return null
  return Math.max(0, Math.min(100, parsed))
}

function formatKg(value: number) {
  const text = Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ',')
  return `${text} kg`
}
