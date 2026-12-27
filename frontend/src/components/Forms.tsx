import { useRef, useState, type FormEvent } from 'react'
import type { ExerciseInput, ManualSessionInput, PlanningInput, SessionInput, Week } from '../types'

interface FormActionsProps {
  submitting: boolean
  onCancel: () => void
}

function FormActions({ submitting, onCancel }: FormActionsProps) {
  return (
    <div className="form-actions">
      <button className="button secondary" type="button" onClick={onCancel}>
        Cancelar
      </button>
      <button className="button primary" type="submit" disabled={submitting}>
        {submitting ? 'Salvando...' : 'Salvar'}
      </button>
    </div>
  )
}

export function PlanningForm({
  initial,
  onSubmit,
  onCancel,
}: {
  initial?: PlanningInput
  onSubmit: (input: PlanningInput) => Promise<void>
  onCancel: () => void
}) {
  const [submitting, setSubmitting] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setSubmitting(true)
    try {
      await onSubmit({
        title: String(data.get('title')),
        description: String(data.get('description')),
        numberOfWeeks: Number(data.get('numberOfWeeks')),
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <label>
        Título
        <input
          name="title"
          required
          autoFocus
          maxLength={50}
          defaultValue={initial?.title}
          placeholder="Ex.: Hipertrofia - ciclo 1"
        />
      </label>
      <label>
        Descrição
        <textarea
          name="description"
          rows={3}
          maxLength={200}
          defaultValue={initial?.description}
          placeholder="Objetivo e contexto do ciclo"
        />
      </label>
      <label>
        Número de semanas
        <input
          name="numberOfWeeks"
          type="number"
          min={1}
          max={52}
          defaultValue={initial?.numberOfWeeks || 4}
          required
        />
      </label>
      <FormActions submitting={submitting} onCancel={onCancel} />
    </form>
  )
}

export function SessionForm({
  initial,
  onSubmit,
  onCancel,
}: {
  initial?: SessionInput
  onSubmit: (input: SessionInput) => Promise<void>
  onCancel: () => void
}) {
  const [submitting, setSubmitting] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setSubmitting(true)
    try {
      await onSubmit({ name: String(data.get('name')), dayOfWeek: String(data.get('dayOfWeek')) })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <label>
        Nome do treino
        <input name="name" defaultValue={initial?.name} required autoFocus placeholder="Ex.: Superiores A" />
      </label>
      <label>
        Dia da semana
        <select name="dayOfWeek" defaultValue={initial?.dayOfWeek || 'MONDAY'}>
          <option value="MONDAY">Segunda-feira</option>
          <option value="TUESDAY">Terça-feira</option>
          <option value="WEDNESDAY">Quarta-feira</option>
          <option value="THURSDAY">Quinta-feira</option>
          <option value="FRIDAY">Sexta-feira</option>
          <option value="SATURDAY">Sábado</option>
          <option value="SUNDAY">Domingo</option>
        </select>
      </label>
      <FormActions submitting={submitting} onCancel={onCancel} />
    </form>
  )
}

type ExerciseDraft = {
  key: number
  name: string
  sets: string
  repetitions: string
  load: string
  notes: string
  cardio: boolean
}

function emptyExercise(key: number): ExerciseDraft {
  return { key, name: '', sets: '3', repetitions: '10', load: '', notes: '', cardio: false }
}

export function ManualSessionForm({
  weeks,
  initialWeekId,
  error,
  onSubmit,
  onCancel,
}: {
  weeks: Week[]
  initialWeekId: string
  error?: string
  onSubmit: (input: ManualSessionInput) => Promise<void>
  onCancel: () => void
}) {
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [exercises, setExercises] = useState<ExerciseDraft[]>([emptyExercise(0)])
  const [selectedWeekIds, setSelectedWeekIds] = useState<string[]>([initialWeekId])
  const nextKey = useRef(1)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    if (selectedWeekIds.length === 0) {
      setFormError('Selecione ao menos uma semana para este treino.')
      return
    }
    setSubmitting(true)
    const data = new FormData(event.currentTarget)
    try {
      await onSubmit({
        name: String(data.get('name')),
        dayOfWeek: String(data.get('dayOfWeek')),
        weekIds: selectedWeekIds,
        exercises: exercises.map(({ key: _key, sets, repetitions, cardio, ...exercise }) => ({
          ...exercise,
          sets: Number(sets),
          repetitions: Number(repetitions),
          cardio,
        })),
      })
    } finally {
      setSubmitting(false)
    }
  }

  function updateExercise(key: number, field: keyof Omit<ExerciseDraft, 'key'>, value: string | boolean) {
    setExercises((items) => items.map((item) => item.key === key
      ? { ...item, [field]: value }
      : item))
  }

  function toggleWeek(weekId: string) {
    setSelectedWeekIds((selected) => selected.includes(weekId)
      ? selected.filter((id) => id !== weekId)
      : [...selected, weekId])
  }

  return (
    <form className="manual-session-form" onSubmit={submit}>
      <p className="form-intro">Cadastre a sessão e todos os exercícios nesta tela. Você pode incluir a sessão em mais de uma semana.</p>
      <div className="form-grid manual-session-meta">
        <label>
          Nome do treino
          <input name="name" required autoFocus maxLength={80} placeholder="Ex.: Superiores A" />
        </label>
        <label>
          Dia da semana
          <select name="dayOfWeek" defaultValue="MONDAY">
            <option value="MONDAY">Segunda-feira</option>
            <option value="TUESDAY">Terça-feira</option>
            <option value="WEDNESDAY">Quarta-feira</option>
            <option value="THURSDAY">Quinta-feira</option>
            <option value="FRIDAY">Sexta-feira</option>
            <option value="SATURDAY">Sábado</option>
            <option value="SUNDAY">Domingo</option>
          </select>
        </label>
      </div>

      <fieldset className="week-picker">
        <legend>Adicionar este treino às semanas</legend>
        <div className="week-picker-options">
          {weeks.map((week) => (
            <label key={week.id} className="week-picker-option">
              <input
                type="checkbox"
                checked={selectedWeekIds.includes(week.id)}
                onChange={() => toggleWeek(week.id)}
              />
              Semana {week.weekNumber}
            </label>
          ))}
        </div>
      </fieldset>

      <section className="exercise-builder" aria-labelledby="exercise-builder-title">
        <div className="exercise-builder-heading">
          <div>
            <h3 id="exercise-builder-title">Exercícios</h3>
            <p>Informe os dados principais; observações são opcionais.</p>
          </div>
          <button
            className="button subtle"
            type="button"
            onClick={() => setExercises((items) => [...items, emptyExercise(nextKey.current++)])}
          >
            + Adicionar exercício
          </button>
        </div>
        <div className="exercise-draft-list">
          {exercises.map((exercise, index) => (
            <fieldset className="exercise-draft" key={exercise.key}>
              <legend>Exercício {index + 1}</legend>
              <label>
                Nome
                <input
                  value={exercise.name}
                  onChange={(event) => updateExercise(exercise.key, 'name', event.target.value)}
                  required
                  maxLength={80}
                  placeholder="Ex.: Supino reto"
                />
              </label>
              <div className="form-grid exercise-draft-fields">
                <label>
                  Séries
                  <input type="number" min={1} value={exercise.sets} onChange={(event) => updateExercise(exercise.key, 'sets', event.target.value)} required />
                </label>
                <label>
                  Repetições
                  <input type="number" min={1} value={exercise.repetitions} onChange={(event) => updateExercise(exercise.key, 'repetitions', event.target.value)} required />
                </label>
                <label>
                  Carga
                  <input value={exercise.load} onChange={(event) => updateExercise(exercise.key, 'load', event.target.value)} maxLength={50} placeholder="Ex.: 40 kg" />
                </label>
              </div>
              <label>
                Observações (opcional)
                <input value={exercise.notes} onChange={(event) => updateExercise(exercise.key, 'notes', event.target.value)} maxLength={1000} placeholder="Ex.: descanso de 90 segundos" />
              </label>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={exercise.cardio}
                  onChange={(event) => updateExercise(exercise.key, 'cardio', event.target.checked)}
                />
                Exercício de cardio
              </label>
              {exercises.length > 1 && (
                <button className="text-button danger remove-exercise-draft" type="button" onClick={() => setExercises((items) => items.filter((item) => item.key !== exercise.key))}>
                  Remover exercício
                </button>
              )}
            </fieldset>
          ))}
        </div>
      </section>

      {(formError || error) && <div className="alert error" role="alert">{formError || error}</div>}
      <div className="form-actions">
        <button className="button secondary" type="button" onClick={onCancel}>Cancelar</button>
        <button className="button primary" type="submit" disabled={submitting}>
          {submitting ? 'Salvando treino...' : 'Salvar treino'}
        </button>
      </div>
    </form>
  )
}

export function ExerciseForm({
  initial,
  onSubmit,
  onCancel,
}: {
  initial?: ExerciseInput
  onSubmit: (input: ExerciseInput) => Promise<void>
  onCancel: () => void
}) {
  const [submitting, setSubmitting] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setSubmitting(true)
    try {
      await onSubmit({
        name: String(data.get('name')),
        sets: Number(data.get('sets')),
        repetitions: Number(data.get('repetitions')),
        load: String(data.get('load')),
        notes: String(data.get('notes')),
        cardio: data.get('cardio') === 'on',
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit}>
      <label>
        Exercício
        <input name="name" defaultValue={initial?.name} required autoFocus placeholder="Ex.: Supino reto" />
      </label>
      <div className="form-grid">
        <label>
          Séries
          <input name="sets" type="number" min={1} defaultValue={initial?.sets || 3} required />
        </label>
        <label>
          Repetições
          <input name="repetitions" type="number" min={1} defaultValue={initial?.repetitions || 10} required />
        </label>
        <label>
          Carga
          <input name="load" defaultValue={initial?.load ?? ''} required placeholder="Ex.: 80 kg, elástico médio" />
        </label>
      </div>
      <label>
        Observações
        <textarea name="notes" rows={2} defaultValue={initial?.notes ?? ''} placeholder="Cadência, descanso, ajustes..." />
      </label>
      <label className="check-row">
        <input name="cardio" type="checkbox" defaultChecked={Boolean(initial?.cardio)} />
        Exercício de cardio
      </label>
      <FormActions submitting={submitting} onCancel={onCancel} />
    </form>
  )
}
