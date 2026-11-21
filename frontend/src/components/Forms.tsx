import { useState, type FormEvent } from 'react'
import type { ExerciseInput, PlanningInput, SessionInput } from '../types'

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
      <FormActions submitting={submitting} onCancel={onCancel} />
    </form>
  )
}
