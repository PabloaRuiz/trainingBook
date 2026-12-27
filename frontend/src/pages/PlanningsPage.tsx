import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useAppBarActions } from '../components/Layout'
import { Modal } from '../components/Modal'
import { PlanningForm } from '../components/Forms'
import { planningApi } from '../services/api'
import { planningSelection } from '../services/selection'
import type { Planning, PlanningInput } from '../types'

export function PlanningsPage() {
  const [plannings, setPlannings] = useState<Planning[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editor, setEditor] = useState<Planning | 'new' | null>(null)
  const [planningPendingDeletion, setPlanningPendingDeletion] = useState<Planning | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    planningApi
      .list()
      .then(setPlannings)
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return plannings
    return plannings.filter(
      (planning) =>
        planning.title.toLowerCase().includes(normalized) ||
        (planning.description || '').toLowerCase().includes(normalized),
    )
  }, [plannings, query])

  const appBarActions = useMemo(
    () => (
      <button className="icon-action" type="button" aria-label="Novo planejamento" onClick={() => setEditor('new')}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2.2" />
        </svg>
      </button>
    ),
    [],
  )
  useAppBarActions(appBarActions)

  function openPlanning(planningId: string) {
    planningSelection.set(planningId)
    navigate('/treinos')
  }

  async function createPlanning(input: PlanningInput) {
    try {
      const created = await planningApi.create(input)
      planningSelection.set(created.id)
      setEditor(null)
      navigate('/treinos')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível criar o planejamento.')
    }
  }

  async function updatePlanning(input: PlanningInput) {
    if (editor === null || editor === 'new') return
    try {
      const updated = await planningApi.update(editor.id, input)
      setPlannings((current) => current.map((item) => (item.id === updated.id ? updated : item)))
      setEditor(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível editar o planejamento.')
    }
  }

  async function removePlanning(planning: Planning) {
    try {
      await planningApi.remove(planning.id)
      setPlannings((current) => current.filter((item) => item.id !== planning.id))
      if (planningSelection.get() === planning.id) planningSelection.clear()
      setPlanningPendingDeletion(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível excluir o planejamento.')
    }
  }

  return (
    <div className="plans-screen">
      {error && <div className="alert error">{error}</div>}

      <div className="toolbar">
        <input
          className="search"
          type="search"
          aria-label="Buscar planejamentos"
          placeholder="Buscar planejamento"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      {loading ? (
        <div className="empty-state">Carregando planejamentos...</div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <h2>Nenhum planejamento encontrado</h2>
          <button className="button primary" type="button" onClick={() => setEditor('new')}>
            Novo planejamento
          </button>
        </div>
      ) : (
        <section className="planning-list" aria-label="Lista de planejamentos">
          {filtered.map((planning) => (
            <article className="planning-card" key={planning.id}>
              <button className="planning-open" type="button" onClick={() => openPlanning(planning.id)}>
                <h2>{planning.title}</h2>
                {planning.description ? <p>{planning.description}</p> : null}
                <div className="planning-progress" aria-label={`Progresso de ${planning.title}`}>
                  <div className="progress-label">
                    <strong>{planning.progressPercentage}% concluído</strong>
                    <span>
                      {planning.completedSessions}/{planning.totalSessions} sessões
                    </span>
                  </div>
                  <div className="progress-bar" aria-hidden="true">
                    <div
                      className="progress-bar-fill"
                      style={{ width: `${planning.progressPercentage}%` }}
                    />
                  </div>
                </div>
                <span className="planning-weeks">{planning.weeks?.length || 0} semanas</span>
              </button>
              <div className="planning-card-actions">
                <button className="text-button" onClick={() => openPlanning(planning.id)}>
                  Abrir treinos
                </button>
                <button className="text-button" onClick={() => setEditor(planning)}>
                  Editar
                </button>
                <button
                  className="text-button danger"
                  onClick={() => setPlanningPendingDeletion(planning)}
                >
                  Excluir
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
      {!loading && filtered.length > 0 && (
        <button className="button secondary add-block" type="button" onClick={() => setEditor('new')}>
          Novo planejamento
        </button>
      )}

      {editor && (
        <Modal title={editor === 'new' ? 'Novo planejamento' : 'Editar planejamento'} onClose={() => setEditor(null)}>
          <PlanningForm
            initial={editor === 'new' ? undefined : editor}
            onSubmit={editor === 'new' ? createPlanning : updatePlanning}
            onCancel={() => setEditor(null)}
          />
        </Modal>
      )}
      {planningPendingDeletion && (
        <ConfirmDialog
          title="Excluir planejamento"
          message={`Excluir o planejamento "${planningPendingDeletion.title}" e toda a sua estrutura?`}
          onCancel={() => setPlanningPendingDeletion(null)}
          onConfirm={() => removePlanning(planningPendingDeletion)}
        />
      )}
    </div>
  )
}
