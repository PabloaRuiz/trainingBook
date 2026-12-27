import { useEffect, useMemo, useState } from 'react'
import type { Exercise, ExecutedSet, Planning, Week } from '../types'

type DraftSet = {
  id: string
  setNumber: number
  loadKg: string
  repetitions: string
}

type Props = {
  planning: Planning
  week: Week
  exercise: Exercise
  onSave: (exercise: Exercise, sets: ExecutedSet[], completed: boolean) => Promise<void>
}

export function SetLogger({ planning, week, exercise, onSave }: Props) {
  const previous = useMemo(() => previousLoads(planning, week, exercise.name), [planning, week, exercise.name])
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

  async function persist(nextRows: DraftSet[], nextCompleted: boolean) {
    setSaving(true)
    setStatus('')
    try {
      await onSave(exercise, nextRows.map(toExecutedSet), nextCompleted)
      setStatus('Pesos salvos neste aparelho.')
    } catch (reason) {
      setStatus(reason instanceof Error ? reason.message : 'Não foi possível salvar os pesos.')
    } finally {
      setSaving(false)
    }
  }

  function updateRow(setNumber: number, field: 'loadKg' | 'repetitions', value: string) {
    setRows((current) => current.map((row) => (row.setNumber === setNumber ? { ...row, [field]: value } : row)))
    setStatus('')
  }

  return (
    <div className="set-logger">
      <p className="set-logger-prescription">
        Prescrito: {exercise.sets ?? '—'} séries
        {prescribed ? ` · ${prescribed} reps` : ''}
        {prescribedLoad != null ? ` · ${formatKg(prescribedLoad)}` : ''}
      </p>
      {previous.summary != null && (
        <p className="set-logger-previous">Semana passada: {formatKg(previous.summary)}</p>
      )}
      <div className="set-logger-rows">
        {rows.map((row) => {
          const currentLoad = parseLoad(row.loadKg)
          const previousLoad = previous.bySet.get(row.setNumber) ?? previous.summary
          const dropped = currentLoad != null && previousLoad != null && currentLoad + 0.05 < previousLoad
          return (
            <div className={dropped ? 'set-log-row dropped' : 'set-log-row'} key={row.id}>
              <span className="set-log-index">Série {row.setNumber}</span>
              <label>
                Peso (kg)
                <input
                  inputMode="decimal"
                  aria-label={`Peso do ${exercise.name}, série ${row.setNumber}`}
                  value={row.loadKg}
                  placeholder="kg"
                  onChange={(event) => updateRow(row.setNumber, 'loadKg', event.target.value)}
                />
              </label>
              <label>
                Reps
                <input
                  inputMode="numeric"
                  aria-label={`Repetições do ${exercise.name}, série ${row.setNumber}`}
                  value={row.repetitions}
                  placeholder="reps"
                  onChange={(event) => updateRow(row.setNumber, 'repetitions', event.target.value)}
                />
              </label>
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
          {saving ? 'Salvando...' : 'Salvar pesos'}
        </button>
      </div>
      {status && <p className="set-logger-status">{status}</p>}
    </div>
  )
}

export function recordedSetCount(exercise: Exercise) {
  return exercise.executedSets?.filter((set) => set.loadKg !== null && set.repetitions !== null).length ?? 0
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
    }
  })
}

function toExecutedSet(row: DraftSet): ExecutedSet {
  return {
    id: row.id,
    setNumber: row.setNumber,
    loadKg: parseLoad(row.loadKg),
    repetitions: parseIntOrNull(row.repetitions),
    rpe: null,
    notes: null,
  }
}

function previousLoads(planning: Planning, week: Week, exerciseName: string) {
  const previousWeek = planning.weeks.find((item) => item.weekNumber === week.weekNumber - 1)
  const bySet = new Map<number, number>()
  if (!previousWeek) return { bySet, summary: null as number | null }
  const exercise = previousWeek.sessions
    .flatMap((session) => session.exercises)
    .find((item) => item.name.toLowerCase() === exerciseName.toLowerCase())
  if (!exercise) return { bySet, summary: null }
  for (const set of exercise.executedSets ?? []) {
    if (set.loadKg != null) bySet.set(set.setNumber, set.loadKg)
  }
  const values = [...bySet.values()]
  const summary = values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : (exercise.prescribedLoadKg ?? parseLoad(exercise.load))
  return { bySet, summary }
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

function formatKg(value: number) {
  const text = Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ',')
  return `${text} kg`
}
