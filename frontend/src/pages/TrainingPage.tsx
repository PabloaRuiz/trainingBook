import { useCallback, useEffect, useMemo, useState } from 'react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ExerciseForm, ManualSessionForm, SessionForm } from '../components/Forms'
import { useAppBarActions } from '../components/Layout'
import { Modal } from '../components/Modal'
import { SelectSheet } from '../components/SelectSheet'
import { prescribedSetCount, recordedSetCount, SetLogger } from '../components/SetLogger'
import { findPreviousRecord, formatPreviousSet, isCardioExercise, previousSetFor } from '../local/history'
import { saveTemplateSpreadsheet } from '../local/templateFile'
import { planningApi } from '../services/api'
import { planningSelection } from '../services/selection'
import type {
  Exercise,
  ExecutedSet,
  ExerciseInput,
  ManualSessionInput,
  Planning,
  PlanningPhase,
  Session,
  SessionInput,
  SpreadsheetImportPreview,
  Week,
} from '../types'

const dayOrder = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'] as const

const dayLabels: Record<string, string> = {
  MONDAY: 'Segunda-feira',
  TUESDAY: 'Terça-feira',
  WEDNESDAY: 'Quarta-feira',
  THURSDAY: 'Quinta-feira',
  FRIDAY: 'Sexta-feira',
  SATURDAY: 'Sábado',
  SUNDAY: 'Domingo',
}

const dayShort: Record<string, string> = {
  MONDAY: 'SEG',
  TUESDAY: 'TER',
  WEDNESDAY: 'QUA',
  THURSDAY: 'QUI',
  FRIDAY: 'SEX',
  SATURDAY: 'SÁB',
  SUNDAY: 'DOM',
}

const jsDayToKey = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']

const phaseLabels: Record<PlanningPhase, string> = {
  ADAPTATION: 'Adaptação',
  BASE: 'Base',
  MAXIMUM: 'Máxima',
}

type Editor =
  | { kind: 'create-session' }
  | { kind: 'session'; session: Session }
  | { kind: 'exercise'; sessionId: string; exercise?: Exercise }
  | { kind: 'session-menu'; session: Session }
  | { kind: 'exercise-menu'; sessionId: string; exercise: Exercise }
  | { kind: 'setup' }
  | null

type PendingDeletion =
  | { kind: 'session'; session: Session }
  | { kind: 'exercise'; sessionId: string; exercise: Exercise }
  | null

type ImportState = {
  file: File
  preview: SpreadsheetImportPreview
  submitting: boolean
} | null

function prescriptionLabel(exercise: Exercise) {
  const reps =
    exercise.prescription?.match(/\d+\s*[–-]\s*\d+/)?.[0] ||
    (exercise.repetitions != null ? String(exercise.repetitions) : '')
  if (exercise.sets && reps) return `${exercise.sets} × ${reps}`
  if (exercise.sets) return `${exercise.sets} séries`
  if (reps) return `${reps} reps`
  return 'Prescrição livre'
}

function loadLabel(exercise: Exercise) {
  if (exercise.prescribedLoadKg != null) return `${exercise.prescribedLoadKg} kg`
  return exercise.load || ''
}

function exerciseDone(exercise: Exercise) {
  return Boolean(exercise.completed) || recordedSetCount(exercise) >= prescribedSetCount(exercise)
}

function pickDefaultDay(sessions: Session[]) {
  const days = dayOrder.filter((day) => sessions.some((session) => session.dayOfWeek === day))
  if (days.length === 0) return null
  const today = jsDayToKey[new Date().getDay()]
  if (days.includes(today as (typeof dayOrder)[number])) return today
  const pending = days.find((day) => sessions.some((session) => session.dayOfWeek === day && !session.completed))
  return pending || days[0]
}

export function TrainingPage() {
  const [plannings, setPlannings] = useState<Planning[]>([])
  const [planning, setPlanning] = useState<Planning | null>(null)
  const [week, setWeek] = useState<Week | null>(null)
  const [phase, setPhase] = useState<PlanningPhase>('ADAPTATION')
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [expandedExerciseId, setExpandedExerciseId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editor, setEditor] = useState<Editor>(null)
  const [pendingDeletion, setPendingDeletion] = useState<PendingDeletion>(null)
  const [importState, setImportState] = useState<ImportState>(null)
  const [importingPreview, setImportingPreview] = useState(false)

  const loadPlanning = useCallback(async (planningId: string, preferredWeekId?: string) => {
    const current = await planningApi.get(planningId)
    setPlanning(current)
    setPlannings((items) => items.map((item) => (item.id === current.id ? current : item)))
    const selectedWeek =
      current.weeks.find((item) => item.id === preferredWeekId) || current.weeks[0] || null
    setWeek(selectedWeek)
    setPhase(selectedWeek?.phase || 'ADAPTATION')
    setSelectedDay((current) => {
      const days = dayOrder.filter((day) => selectedWeek?.sessions.some((session) => session.dayOfWeek === day))
      if (current && days.includes(current as (typeof dayOrder)[number])) return current
      return pickDefaultDay(selectedWeek?.sessions || [])
    })
  }, [])

  useEffect(() => {
    planningApi
      .list()
      .then(async (items) => {
        setPlannings(items)
        const saved = planningSelection.get()
        const selected = items.find((item) => item.id === saved) || items[0]
        if (selected) {
          planningSelection.set(selected.id)
          await loadPlanning(selected.id)
        }
      })
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setLoading(false))
  }, [loadPlanning])

  async function runMutation(action: () => Promise<unknown>) {
    if (!planning || !week) return
    setError('')
    try {
      await action()
      await loadPlanning(planning.id, week.id)
      setEditor(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível salvar a alteração.')
    }
  }

  async function changePlanning(planningId: string) {
    planningSelection.set(planningId)
    setLoading(true)
    try {
      await loadPlanning(planningId)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível carregar o planejamento.')
    } finally {
      setLoading(false)
    }
  }

  function changeWeek(weekId: string) {
    const selected = planning?.weeks.find((item) => item.id === weekId) || null
    setWeek(selected)
    setPhase(selected?.phase || 'ADAPTATION')
    setSelectedDay((current) => {
      const days = dayOrder.filter((day) => selected?.sessions.some((session) => session.dayOfWeek === day))
      if (current && days.includes(current as (typeof dayOrder)[number])) return current
      return pickDefaultDay(selected?.sessions || [])
    })
    setExpandedExerciseId(null)
  }

  async function saveSession(input: SessionInput) {
    if (!planning || !week || editor?.kind !== 'session') return
    await runMutation(() =>
      planningApi.updateSession(planning.id, week.id, editor.session.id, input),
    )
  }

  async function saveManualSession(input: ManualSessionInput) {
    if (!planning || editor?.kind !== 'create-session') return
    await runMutation(() => planningApi.createManualSession(planning.id, input))
  }

  async function saveExercise(input: ExerciseInput) {
    if (!planning || !week || editor?.kind !== 'exercise') return
    await runMutation(() =>
      editor.exercise
        ? planningApi.updateExercise(planning.id, week.id, editor.sessionId, editor.exercise.id, input)
        : planningApi.createExercise(planning.id, week.id, editor.sessionId, input),
    )
  }

  async function removeSession(session: Session) {
    if (!planning || !week) return
    await runMutation(() => planningApi.removeSession(planning.id, week.id, session.id))
  }

  async function removeExercise(sessionId: string, exercise: Exercise) {
    if (!planning || !week) return
    await runMutation(() => planningApi.removeExercise(planning.id, week.id, sessionId, exercise.id))
  }

  async function saveLoggedSets(sessionId: string, exercise: Exercise, sets: ExecutedSet[], completed: boolean) {
    if (!planning || !week) return
    setError('')
    try {
      await planningApi.updateExercise(planning.id, week.id, sessionId, exercise.id, {
        name: exercise.name,
        sets: exercise.sets,
        repetitions: exercise.repetitions,
        load: exercise.load,
        notes: exercise.notes,
        cardio: exercise.cardio,
        category: exercise.category,
        executedSets: sets,
        completed,
      })
      await loadPlanning(planning.id, week.id)
      setExpandedExerciseId(exercise.id)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível salvar a alteração.')
      throw reason
    }
  }

  async function toggleSessionCompletion(session: Session) {
    if (!planning || !week) return
    await runMutation(() =>
      planningApi.updateSessionCompletion(planning.id, week.id, session.id, !session.completed),
    )
  }

  async function previewImport(file: File | null) {
    if (!planning || !file) return
    setImportingPreview(true)
    setError('')
    try {
      const preview = await planningApi.previewSpreadsheetImport(planning.id, file)
      setImportState({ file, preview, submitting: false })
      setEditor(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível gerar a prévia da planilha.')
    } finally {
      setImportingPreview(false)
    }
  }

  async function confirmImport() {
    if (!planning || !week || !importState) return
    setImportState((current) => (current ? { ...current, submitting: true } : current))
    setError('')
    try {
      const updated = await planningApi.importSpreadsheet(planning.id, importState.file)
      setPlanning(updated)
      const selectedWeek = updated.weeks.find((item) => item.id === week.id) || updated.weeks[0] || null
      setWeek(selectedWeek)
      setPhase(selectedWeek?.phase || 'ADAPTATION')
      setSelectedDay(pickDefaultDay(selectedWeek?.sessions || []))
      setImportState(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível importar a planilha.')
      setImportState((current) => (current ? { ...current, submitting: false } : current))
    }
  }

  const trainingDays = useMemo(() => {
    if (!week) return []
    return dayOrder.filter((day) => week.sessions.some((session) => session.dayOfWeek === day))
  }, [week])

  const visibleSessions = useMemo(() => {
    if (!week || !selectedDay) return []
    return week.sessions.filter((session) => session.dayOfWeek === selectedDay)
  }, [week, selectedDay])

  const appBarActions = useMemo(
    () => (
      <>
        <button
          className="icon-action"
          type="button"
          aria-label="Planilha e fase"
          disabled={!planning}
          onClick={() => setEditor({ kind: 'setup' })}
        >
          <SheetIcon />
        </button>
        <button
          className="icon-action"
          type="button"
          aria-label="Novo treino"
          disabled={!planning || !week}
          onClick={() => setEditor({ kind: 'create-session' })}
        >
          <PlusIcon />
        </button>
      </>
    ),
    [planning, week],
  )
  useAppBarActions(appBarActions)

  if (loading) return <div className="empty-state">Carregando treinos...</div>

  return (
    <div className="training-screen">
      {planning && week && (
        <div className="workout-context">
          <SelectSheet
            label="Planejamento"
            hideLabel
            value={planning.id}
            options={plannings.map((item) => ({ value: item.id, label: item.title }))}
            onChange={(planningId) => void changePlanning(planningId)}
          />
          <SelectSheet
            label="Semana"
            hideLabel
            value={week.id}
            options={planning.weeks.map((item) => ({ value: item.id, label: `Semana ${item.weekNumber}` }))}
            onChange={changeWeek}
          />
        </div>
      )}

      {error && <div className="alert error">{error}</div>}

      {!planning ? (
        <div className="empty-state">
          <h2>Nenhum planejamento disponível</h2>
          <p>Crie um planejamento na tela Planos para montar seus treinos.</p>
        </div>
      ) : !week ? (
        <div className="empty-state">
          <h2>Planejamento sem semanas</h2>
          <p>Este planejamento ainda não tem semanas configuradas.</p>
        </div>
      ) : (
        <>
          {trainingDays.length === 0 ? (
            <div className="empty-state compact">
              <p>Nenhum treino nesta semana.</p>
              <button className="button primary" type="button" onClick={() => setEditor({ kind: 'create-session' })}>
                Novo treino
              </button>
            </div>
          ) : (
            <>
              <div className="day-strip" role="tablist" aria-label="Dias com treino">
                {trainingDays.map((day) => {
                  const sessions = week.sessions.filter((session) => session.dayOfWeek === day)
                  const done = sessions.every((session) => session.completed)
                  const selected = selectedDay === day
                  return (
                    <button
                      key={day}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      aria-label={`${dayLabels[day]}${done ? ', concluído' : ''}`}
                      className={`day-chip${selected ? ' selected' : ''}${done ? ' done' : ''}`}
                      onClick={() => {
                        setSelectedDay(day)
                        setExpandedExerciseId(null)
                      }}
                    >
                      <span>{dayShort[day]}</span>
                      {done ? <i className="day-chip-mark" aria-hidden="true" /> : null}
                    </button>
                  )
                })}
              </div>

              {visibleSessions.map((session) => {
                const doneCount = session.exercises.filter(exerciseDone).length
                return (
                  <article className="day-session" key={session.id}>
                    <header className="day-session-header">
                      <div>
                        <p className="session-day">{dayLabels[session.dayOfWeek] || session.dayOfWeek}</p>
                        <h2>{session.name}</h2>
                        <p className="session-progress">
                          {doneCount} de {session.exercises.length}{' '}
                          {session.exercises.length === 1 ? 'exercício' : 'exercícios'}
                        </p>
                      </div>
                      <button
                        className="icon-action"
                        type="button"
                        aria-label={`Mais ações de ${session.name}`}
                        onClick={() => setEditor({ kind: 'session-menu', session })}
                      >
                        <MoreIcon />
                      </button>
                    </header>

                    <div className="exercise-cards">
                      {session.exercises.map((exercise) => {
                        const open = expandedExerciseId === exercise.id
                        const recorded = recordedSetCount(exercise)
                        const total = prescribedSetCount(exercise)
                        return (
                          <article className={open ? 'exercise-card open' : 'exercise-card'} key={exercise.id}>
                            <div className="exercise-card-top">
                              <button
                                className="exercise-summary"
                                type="button"
                                aria-expanded={open}
                                onClick={() => setExpandedExerciseId(open ? null : exercise.id)}
                              >
                                <strong>{exercise.name}</strong>
                                <span className="exercise-prescription">
                                  {isCardioExercise(exercise)
                                    ? 'Cardio'
                                    : `${prescriptionLabel(exercise)}${loadLabel(exercise) ? ` · ${loadLabel(exercise)}` : ''}`}
                                </span>
                                <span className="exercise-status">
                                  {exercise.completed
                                    ? 'Feito'
                                    : `${recorded}/${total} ${isCardioExercise(exercise) ? (total === 1 ? 'bloco' : 'blocos') : 'séries'}`}
                                </span>
                                {(() => {
                                  const previous = findPreviousRecord(plannings, planning.id, week.weekNumber, exercise.name)
                                  const label = formatPreviousSet(
                                    previousSetFor(previous, 1),
                                    isCardioExercise(exercise),
                                  )
                                  return !open && label ? <span className="exercise-previous">{label}</span> : null
                                })()}
                              </button>
                              <button
                                className="icon-action"
                                type="button"
                                aria-label={`Mais ações de ${exercise.name}`}
                                onClick={() =>
                                  setEditor({ kind: 'exercise-menu', sessionId: session.id, exercise })
                                }
                              >
                                <MoreIcon />
                              </button>
                            </div>
                            {open && (
                              <div className="exercise-card-body">
                                <SetLogger
                                  planning={planning}
                                  plannings={plannings}
                                  week={week}
                                  exercise={exercise}
                                  onSave={(current, sets, completed) =>
                                    saveLoggedSets(session.id, current, sets, completed)
                                  }
                                />
                                {exercise.notes?.trim() ? <p className="exercise-notes">{exercise.notes}</p> : null}
                              </div>
                            )}
                          </article>
                        )
                      })}
                    </div>

                    {session.exercises.length === 0 && (
                      <p className="table-empty">Nenhum exercício nesta sessão.</p>
                    )}

                    <button
                      className="text-button add-quiet"
                      type="button"
                      onClick={() => setEditor({ kind: 'exercise', sessionId: session.id })}
                    >
                      Adicionar exercício
                    </button>
                    <button
                      className={session.completed ? 'button success session-done' : 'button primary session-done'}
                      type="button"
                      onClick={() => void toggleSessionCompletion(session)}
                    >
                      {session.completed ? 'Treino feito' : 'Marcar como concluído'}
                    </button>
                  </article>
                )
              })}
            </>
          )}
        </>
      )}

      {editor?.kind === 'setup' && planning && week && (
        <Modal title="Planilha e fase" onClose={() => setEditor(null)}>
          <div className="setup-sheet">
            <div className="import-label">
              <span className="control-label">Importação</span>
              <a
                className="button subtle template-download"
                href="/modelo-treino.xlsx"
                download
                onClick={(event) => {
                  void saveTemplateSpreadsheet(event).catch((reason: unknown) => {
                    setError(reason instanceof Error ? reason.message : 'Não foi possível salvar o modelo.')
                  })
                }}
              >
                Baixar modelo XLSX
              </a>
              <button
                className="button secondary"
                type="button"
                onClick={() => document.getElementById('spreadsheet-import-input')?.click()}
                disabled={!planning || importingPreview}
              >
                {importingPreview ? 'Gerando prévia...' : 'Importar planilha'}
              </button>
              <input
                id="spreadsheet-import-input"
                className="visually-hidden"
                type="file"
                accept=".xlsx"
                aria-label="Importar planilha"
                onChange={(event) => {
                  const file = event.target.files?.[0] || null
                  void previewImport(file)
                  event.currentTarget.value = ''
                }}
              />
              <small className="template-help">A prévia aparece antes de qualquer substituição.</small>
            </div>
            <section className="phase-panel">
              <div>
                <span className="eyebrow">Semana {week.weekNumber}</span>
                <h2>Fase do ciclo</h2>
              </div>
              <SelectSheet
                label="Fase da semana"
                hideLabel
                value={phase}
                options={Object.entries(phaseLabels).map(([value, label]) => ({ value, label }))}
                onChange={(value) => setPhase(value as PlanningPhase)}
              />
              <button
                className="button secondary"
                disabled={phase === week.phase}
                onClick={() => runMutation(() => planningApi.updateWeek(planning.id, week.id, { phase }))}
              >
                Salvar fase
              </button>
            </section>
          </div>
        </Modal>
      )}

      {editor?.kind === 'create-session' && planning && week && (
        <Modal title="Novo treino" onClose={() => setEditor(null)} wide>
          <ManualSessionForm
            weeks={planning.weeks}
            initialWeekId={week.id}
            error={error}
            onSubmit={saveManualSession}
            onCancel={() => setEditor(null)}
          />
        </Modal>
      )}
      {editor?.kind === 'session' && (
        <Modal title="Editar treino" onClose={() => setEditor(null)}>
          <SessionForm initial={editor.session} onSubmit={saveSession} onCancel={() => setEditor(null)} />
        </Modal>
      )}
      {editor?.kind === 'exercise' && (
        <Modal title={editor.exercise ? 'Editar exercício' : 'Novo exercício'} onClose={() => setEditor(null)}>
          <ExerciseForm initial={editor.exercise} onSubmit={saveExercise} onCancel={() => setEditor(null)} />
        </Modal>
      )}
      {editor?.kind === 'session-menu' && (
        <Modal title={editor.session.name} onClose={() => setEditor(null)}>
          <div className="action-sheet">
            <button
              className="button secondary"
              type="button"
              onClick={() => setEditor({ kind: 'session', session: editor.session })}
            >
              Editar treino
            </button>
            <button
              className="button danger"
              type="button"
              onClick={() => {
                setPendingDeletion({ kind: 'session', session: editor.session })
                setEditor(null)
              }}
            >
              Excluir treino
            </button>
          </div>
        </Modal>
      )}
      {editor?.kind === 'exercise-menu' && (
        <Modal title={editor.exercise.name} onClose={() => setEditor(null)}>
          <div className="action-sheet">
            <button
              className="button secondary"
              type="button"
              onClick={() =>
                setEditor({ kind: 'exercise', sessionId: editor.sessionId, exercise: editor.exercise })
              }
            >
              Editar exercício
            </button>
            <button
              className="button danger"
              type="button"
              aria-label={`Excluir ${editor.exercise.name}`}
              onClick={() => {
                setPendingDeletion({
                  kind: 'exercise',
                  sessionId: editor.sessionId,
                  exercise: editor.exercise,
                })
                setEditor(null)
              }}
            >
              Excluir exercício
            </button>
          </div>
        </Modal>
      )}
      {pendingDeletion?.kind === 'session' && (
        <ConfirmDialog
          title="Excluir sessão"
          message={`Excluir o treino "${pendingDeletion.session.name}" e todos os seus exercícios?`}
          onCancel={() => setPendingDeletion(null)}
          onConfirm={() => void removeSession(pendingDeletion.session)}
        />
      )}
      {pendingDeletion?.kind === 'exercise' && (
        <ConfirmDialog
          title="Excluir exercício"
          message={`Excluir o exercício "${pendingDeletion.exercise.name}" desta sessão?`}
          onCancel={() => setPendingDeletion(null)}
          onConfirm={() => void removeExercise(pendingDeletion.sessionId, pendingDeletion.exercise)}
        />
      )}
      {importState && (
        <Modal title="Prévia da importação" onClose={() => setImportState(null)}>
          <div className="import-preview">
            <div className="import-summary">
              <div>
                <strong>
                  {importState.preview.sessionCount}{' '}
                  {importState.preview.sessionCount === 1 ? 'sessão' : 'sessões'}
                </strong>
                <span>
                  {importState.preview.exerciseCount}{' '}
                  {importState.preview.exerciseCount === 1 ? 'exercício' : 'exercícios'}
                </span>
              </div>
              <div>
                <strong>{importState.preview.weeksFound} semanas</strong>
                <span>Planejamento com {importState.preview.planningWeeks} semanas</span>
              </div>
            </div>
            <div className="import-replacement-note" role="note">
              <strong>Antes de confirmar:</strong> esta importação substituirá as sessões atuais deste planejamento.
              Cancelar mantém todos os dados salvos. Confira as semanas e os exercícios abaixo.
            </div>
            {!importState.preview.compatible && (
              <div className="alert error">
                A planilha tem {importState.preview.weeksFound} semanas, mas o planejamento tem{' '}
                {importState.preview.planningWeeks}. Ajuste a quantidade de semanas na planilha ou crie um planejamento com o mesmo total e gere a prévia novamente.
              </div>
            )}
            {importState.preview.alerts.length > 0 && (
              <div className="import-alerts">
                {importState.preview.alerts.map((alert) => (
                  <div className="alert import-alert" role="status" key={alert}>
                    {alert}
                  </div>
                ))}
              </div>
            )}
            <div className="import-session-list">
              {importState.preview.sessions.map((session) => (
                <article className="import-session-card" key={`${session.dayOfWeek}-${session.name}`}>
                  <div className="import-session-header">
                    <span className="pill">{dayLabels[session.dayOfWeek] || session.dayOfWeek}</span>
                    <strong>{session.name}</strong>
                    <span>
                      {session.exerciseCount}{' '}
                      {session.exerciseCount === 1 ? 'exercício' : 'exercícios'}
                    </span>
                  </div>
                  <ul className="import-exercise-list">
                    {session.exercises.map((exercise) => (
                      <li key={`${session.name}-${exercise.name}`}>
                        <strong>{exercise.name}</strong>
                        <span>{exercise.prescription}</span>
                        {(exercise.weeklySets?.length || 0) > 0 ? (
                          <details className="import-week-details">
                            <summary>Conferir séries por semana</summary>
                            {exercise.weeklySets?.map((sets, index) => (
                              <p key={index}>
                                <b>Semana {index + 1}:</b>{' '}
                                {sets.map((set) => {
                                  const hasResult = set.loadKg !== null && set.repetitions !== null
                                  const result = hasResult
                                    ? `${set.loadKg} kg × ${set.repetitions} reps`
                                    : 'sem execução registrada'
                                  return `S${set.setNumber}: ${result}${set.rpe === null ? '' : `, RPE ${set.rpe}`}`
                                }).join(' · ')}
                              </p>
                            ))}
                          </details>
                        ) : exercise.weekDetails?.some(Boolean) ? (
                          <details className="import-week-details">
                            <summary>Conferir valores semanais</summary>
                            {exercise.weekDetails?.map((detail, index) => detail && (
                              <p key={index}><b>Semana {index + 1}:</b> {detail}</p>
                            ))}
                          </details>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <div className="form-actions">
              <button className="button secondary" type="button" onClick={() => setImportState(null)}>
                Cancelar
              </button>
              <button
                className="button primary"
                type="button"
                disabled={!importState.preview.compatible || importState.submitting}
                onClick={() => void confirmImport()}
              >
                {importState.submitting ? 'Importando...' : 'Confirmar substituição'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" />
    </svg>
  )
}

function SheetIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M7 4.5h7.5L19 9v10.5a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 6 19.5v-13A1.5 1.5 0 0 1 7.5 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path d="M14.5 4.5V9H19" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9 13h6M9 16.5h4" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  )
}

function MoreIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="6" r="1.6" fill="currentColor" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
      <circle cx="12" cy="18" r="1.6" fill="currentColor" />
    </svg>
  )
}
