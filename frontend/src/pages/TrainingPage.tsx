import { useCallback, useEffect, useState } from 'react'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ExerciseForm, ManualSessionForm, SessionForm } from '../components/Forms'
import { Modal } from '../components/Modal'
import { SetLogger } from '../components/SetLogger'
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

function recordedSets(exercise: Exercise) {
  return exercise.executedSets?.filter((set) => set.loadKg !== null && set.repetitions !== null) ?? []
}

const dayLabels: Record<string, string> = {
  MONDAY: 'Segunda-feira',
  TUESDAY: 'Terça-feira',
  WEDNESDAY: 'Quarta-feira',
  THURSDAY: 'Quinta-feira',
  FRIDAY: 'Sexta-feira',
  SATURDAY: 'Sábado',
  SUNDAY: 'Domingo',
}

const phaseLabels: Record<PlanningPhase, string> = {
  ADAPTATION: 'Adaptação',
  BASE: 'Base',
  MAXIMUM: 'Máxima',
}

type Editor =
  | { kind: 'create-session' }
  | { kind: 'session'; session: Session }
  | { kind: 'exercise'; sessionId: string; exercise?: Exercise }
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

export function TrainingPage() {
  const [plannings, setPlannings] = useState<Planning[]>([])
  const [planning, setPlanning] = useState<Planning | null>(null)
  const [week, setWeek] = useState<Week | null>(null)
  const [phase, setPhase] = useState<PlanningPhase>('ADAPTATION')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editor, setEditor] = useState<Editor>(null)
  const [pendingDeletion, setPendingDeletion] = useState<PendingDeletion>(null)
  const [importState, setImportState] = useState<ImportState>(null)
  const [importingPreview, setImportingPreview] = useState(false)

  const loadPlanning = useCallback(async (planningId: string, preferredWeekId?: string) => {
    const current = await planningApi.get(planningId)
    setPlanning(current)
    const selectedWeek =
      current.weeks.find((item) => item.id === preferredWeekId) || current.weeks[0] || null
    setWeek(selectedWeek)
    setPhase(selectedWeek?.phase || 'ADAPTATION')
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
    await runMutation(() =>
      planningApi.updateExercise(planning.id, week.id, sessionId, exercise.id, {
        name: exercise.name,
        sets: exercise.sets,
        repetitions: exercise.repetitions,
        load: exercise.load,
        notes: exercise.notes,
        executedSets: sets,
        completed,
      }),
    )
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
      setImportState(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível importar a planilha.')
      setImportState((current) => (current ? { ...current, submitting: false } : current))
    }
  }

  if (loading) return <div className="empty-state">Carregando treinos...</div>

  return (
    <div>
      <header className="page-header training-header">
        <div>
          <span className="eyebrow">Sessões</span>
          <h1>Treinos</h1>
          <p>Sessões, exercícios e o registro de cada série.</p>
        </div>
        <div className="header-selects workout-context">
          <label>
            Planejamento
            <select value={planning?.id || ''} onChange={(event) => changePlanning(event.target.value)}>
              {plannings.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Semana
            <select value={week?.id || ''} onChange={(event) => changeWeek(event.target.value)}>
              {planning?.weeks.map((item) => (
                <option key={item.id} value={item.id}>
                  Semana {item.weekNumber}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      {error && <div className="alert error">{error}</div>}

      {!planning ? (
        <div className="empty-state">
          <h2>Nenhum planejamento disponível</h2>
          <p>Crie um planejamento na tela Planejamentos para montar seus treinos.</p>
        </div>
      ) : !week ? (
        <div className="empty-state">
          <h2>Planejamento sem semanas</h2>
          <p>O backend ainda não disponibilizou semanas para este planejamento.</p>
        </div>
      ) : (
        <>
          <details className="training-setup">
            <summary>Planilha e fase da semana</summary>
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
            <select
              aria-label="Fase da semana"
              value={phase}
              onChange={(event) => setPhase(event.target.value as PlanningPhase)}
            >
              {Object.entries(phaseLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <button
              className="button secondary"
              disabled={phase === week.phase}
              onClick={() => runMutation(() => planningApi.updateWeek(planning.id, week.id, { phase }))}
            >
              Salvar fase
            </button>
          </section>
          </details>

          <div className="section-heading">
            <div>
              <h2>Sessões da semana</h2>
              <p>{week.sessions.length} treino(s) configurado(s)</p>
            </div>
            <button className="button primary" onClick={() => setEditor({ kind: 'create-session' })}>
              + Montar treino
            </button>
          </div>

          {week.sessions.length === 0 ? (
            <div className="empty-state compact">Adicione a primeira sessão desta semana.</div>
          ) : (
            <div className="session-list">
              {week.sessions.map((session) => (
                <article className="session-card" key={session.id}>
                  <header>
                    <div>
                      <span className="pill">{dayLabels[session.dayOfWeek] || session.dayOfWeek}</span>
                      <h3>{session.name}</h3>
                      {session.completed && <p className="session-done-note">Treino feito</p>}
                    </div>
                    <div className="inline-actions">
                      <button className="text-button" onClick={() => setEditor({ kind: 'session', session })}>
                        Editar
                      </button>
                      <button
                        className="text-button danger"
                        onClick={() => setPendingDeletion({ kind: 'session', session })}
                      >
                        Excluir
                      </button>
                    </div>
                  </header>
                  <div className="exercise-table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Exercício</th>
                          <th>Categoria</th>
                          <th>Séries</th>
                          <th>Reps prescritas</th>
                          <th>Carga prescrita</th>
                          <th>Execução por série</th>
                          <th>Observações</th>
                          <th aria-label="Ações" />
                        </tr>
                      </thead>
                      <tbody>
                        {session.exercises.map((exercise) => (
                          <tr key={exercise.id}>
                            <td>
                              <strong>{exercise.name}</strong>
                            </td>
                            <td>{exercise.category || '—'}</td>
                            <td>{exercise.sets ?? '—'}</td>
                            <td>{exercise.prescription?.match(/\d+\s*[–-]\s*\d+/)?.[0] || exercise.repetitions || '—'}</td>
                            <td>{exercise.prescribedLoadKg ? `${exercise.prescribedLoadKg} kg` : exercise.load || '—'}</td>
                            <td>{exercise.executedSets?.some((set) => set.loadKg !== null && set.repetitions !== null)
                              ? exercise.executedSets?.map((set) => set.loadKg !== null && set.repetitions !== null
                                  ? `S${set.setNumber}: ${set.loadKg} kg × ${set.repetitions}${set.rpe === null ? '' : ` (RPE ${set.rpe})`}`
                                  : null).filter(Boolean).join(' · ')
                              : '—'}</td>
                            <td>{exercise.notes || '—'}</td>
                            <td>
                              <div className="inline-actions">
                                <button
                                  className="text-button"
                                  aria-label={`Editar ${exercise.name}`}
                                  onClick={() =>
                                    setEditor({ kind: 'exercise', sessionId: session.id, exercise })
                                  }
                                >
                                  Editar
                                </button>
                                <button
                                  className="text-button danger"
                                  aria-label={`Excluir ${exercise.name}`}
                                  onClick={() =>
                                    setPendingDeletion({ kind: 'exercise', sessionId: session.id, exercise })
                                  }
                                >
                                  Excluir
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {session.exercises.length === 0 && (
                      <p className="table-empty">Nenhum exercício nesta sessão.</p>
                    )}
                  </div>
                  <div className="exercise-cards">
                    {session.exercises.map((exercise) => (
                      <article className="exercise-card" key={exercise.id}>
                        <div className="exercise-card-header">
                          <strong>{exercise.name}</strong>
                          <div className="inline-actions">
                            <button
                              className="text-button"
                              type="button"
                              onClick={() =>
                                setEditor({ kind: 'exercise', sessionId: session.id, exercise })
                              }
                            >
                              Editar
                            </button>
                            <button
                              className="text-button danger"
                              type="button"
                              onClick={() =>
                                setPendingDeletion({ kind: 'exercise', sessionId: session.id, exercise })
                              }
                            >
                              Excluir
                            </button>
                          </div>
                        </div>
                        <dl className="exercise-metadata">
                          <div>
                            <dt>Séries</dt>
                            <dd>{exercise.sets ?? '—'}</dd>
                          </div>
                          <div>
                            <dt>Reps prescritas</dt>
                            <dd>{exercise.prescription?.match(/\d+\s*[–-]\s*\d+/)?.[0] || exercise.repetitions || '—'}</dd>
                          </div>
                          <div>
                            <dt>Carga prescrita</dt>
                            <dd>
                              {exercise.prescribedLoadKg != null
                                ? `${exercise.prescribedLoadKg} kg`
                                : exercise.executedSets?.some((set) => set.loadKg != null)
                                  ? '—'
                                  : exercise.load || '—'}
                            </dd>
                          </div>
                          <div className="set-logger-slot">
                            <dt className="visually-hidden">Execução</dt>
                            <dd>
                              <SetLogger
                                planning={planning}
                                week={week}
                                exercise={exercise}
                                onSave={(current, sets, completed) =>
                                  saveLoggedSets(session.id, current, sets, completed)
                                }
                              />
                            </dd>
                          </div>
                          <div>
                            <dt>Observações</dt>
                            <dd>{exercise.notes || '—'}</dd>
                          </div>
                        </dl>
                      </article>
                    ))}
                  </div>
                  <button
                    className="button subtle"
                    onClick={() => setEditor({ kind: 'exercise', sessionId: session.id })}
                  >
                    + Adicionar exercício
                  </button>
                  <button
                    className={session.completed ? 'button success session-done' : 'button primary session-done'}
                    type="button"
                    onClick={() => void toggleSessionCompletion(session)}
                  >
                    {session.completed ? 'Treino feito' : 'Marcar como concluído'}
                  </button>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {editor?.kind === 'create-session' && planning && week && (
        <Modal title="Montar treino" onClose={() => setEditor(null)} wide>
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
        <Modal title="Editar sessão" onClose={() => setEditor(null)}>
          <SessionForm initial={editor.session} onSubmit={saveSession} onCancel={() => setEditor(null)} />
        </Modal>
      )}
      {editor?.kind === 'exercise' && (
        <Modal title={editor.exercise ? 'Editar exercício' : 'Novo exercício'} onClose={() => setEditor(null)}>
          <ExerciseForm initial={editor.exercise} onSubmit={saveExercise} onCancel={() => setEditor(null)} />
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
