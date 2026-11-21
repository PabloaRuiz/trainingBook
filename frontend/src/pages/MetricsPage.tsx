import { useEffect, useState } from 'react'
import { planningApi } from '../services/api'
import { planningSelection } from '../services/selection'
import type { LoadProgression, LoadProgressionExercise, Planning } from '../types'

const dayLabels: Record<string, string> = {
  MONDAY: 'Segunda-feira',
  TUESDAY: 'Terça-feira',
  WEDNESDAY: 'Quarta-feira',
  THURSDAY: 'Quinta-feira',
  FRIDAY: 'Sexta-feira',
  SATURDAY: 'Sábado',
  SUNDAY: 'Domingo',
}

const chartWidth = 760
const chartHeight = 280
const chartPadding = { top: 20, right: 20, bottom: 40, left: 52 }

function formatLoad(value: number) {
  return value % 1 === 0 ? `${value}` : value.toFixed(1).replace('.', ',')
}

function buildChartPoints(points: LoadProgressionExercise['points']) {
  if (points.length === 0) return ''

  const minWeek = Math.min(...points.map((point) => point.weekNumber))
  const maxWeek = Math.max(...points.map((point) => point.weekNumber))
  const minLoad = Math.min(...points.map((point) => point.numericLoad))
  const maxLoad = Math.max(...points.map((point) => point.numericLoad))
  const innerWidth = chartWidth - chartPadding.left - chartPadding.right
  const innerHeight = chartHeight - chartPadding.top - chartPadding.bottom
  const weekSpan = Math.max(1, maxWeek - minWeek)
  const loadSpan = Math.max(1, maxLoad - minLoad)

  return points
    .map((point) => {
      const x = chartPadding.left + ((point.weekNumber - minWeek) / weekSpan) * innerWidth
      const y =
        chartHeight -
        chartPadding.bottom -
        ((point.numericLoad - minLoad) / loadSpan) * innerHeight

      return `${x},${y}`
    })
    .join(' ')
}

function buildChartCoordinates(points: LoadProgressionExercise['points']) {
  const pointList = buildChartPoints(points)
  return pointList ? pointList.split(' ').map((value) => value.split(',').map(Number)) : []
}

export function MetricsPage() {
  const [plannings, setPlannings] = useState<Planning[]>([])
  const [planning, setPlanning] = useState<Planning | null>(null)
  const [metrics, setMetrics] = useState<LoadProgression | null>(null)
  const [selectedExercise, setSelectedExercise] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    planningApi
      .list()
      .then(async (items) => {
        setPlannings(items)
        const saved = planningSelection.get()
        const selected = items.find((item) => item.id === saved) || items[0] || null
        if (!selected) return
        planningSelection.set(selected.id)
        await loadMetrics(selected.id)
      })
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setLoading(false))
  }, [])

  async function loadMetrics(planningId: string) {
    setError('')
    try {
      const [currentPlanning, currentMetrics] = await Promise.all([
        planningApi.get(planningId),
        planningApi.getLoadProgression(planningId),
      ])

      setPlanning(currentPlanning)
      setMetrics(currentMetrics)
      setSelectedExercise((current) => {
        if (currentMetrics.exercises.some((item) => item.exerciseName === current)) return current
        return currentMetrics.exercises[0]?.exerciseName || ''
      })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível carregar as métricas.')
    }
  }

  async function changePlanning(planningId: string) {
    planningSelection.set(planningId)
    setLoading(true)
    await loadMetrics(planningId)
    setLoading(false)
  }

  const selectedSeries =
    metrics?.exercises.find((exercise) => exercise.exerciseName === selectedExercise) || null
  const chartCoordinates = selectedSeries ? buildChartCoordinates(selectedSeries.points) : []
  const peakLoad = selectedSeries ? Math.max(...selectedSeries.points.map((point) => point.numericLoad)) : 0
  const exerciseOptions = metrics?.exercises || []

  if (loading) return <div className="empty-state">Carregando métricas...</div>

  return (
    <div>
      <header className="page-header training-header">
        <div>
          <span className="eyebrow">Acompanhamento do ciclo</span>
          <h1>Métricas</h1>
          <p>Visualize evolução de carga, aderência e lacunas de registro em cada planejamento.</p>
        </div>
        <div className="header-selects metrics-header-selects">
          <label>
            Planejamento
            <select
              aria-label="Selecionar planejamento"
              value={planning?.id || ''}
              onChange={(event) => void changePlanning(event.target.value)}
            >
              {plannings.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Exercício
            <select
              aria-label="Selecionar exercício"
              value={selectedExercise}
              onChange={(event) => setSelectedExercise(event.target.value)}
              disabled={exerciseOptions.length === 0}
            >
              {exerciseOptions.length > 0 ? (
                exerciseOptions.map((exercise) => (
                  <option key={exercise.exerciseName} value={exercise.exerciseName}>
                    {exercise.exerciseName}
                  </option>
                ))
              ) : (
                <option value="">Sem dados</option>
              )}
            </select>
          </label>
        </div>
      </header>

      {error && <div className="alert error">{error}</div>}

      {!planning ? (
        <div className="empty-state">
          <h2>Nenhum planejamento disponível</h2>
          <p>Crie um planejamento para começar a acompanhar a evolução de carga.</p>
        </div>
      ) : (
        <>
          <section className="metrics-summary-grid">
            <article className="metrics-stat-card">
              <span className="pill">Aderência</span>
              <strong>{planning.progressPercentage}%</strong>
              <p>
                {planning.completedSessions}/{planning.totalSessions} sessões concluídas
              </p>
            </article>
            <article className="metrics-stat-card">
              <span className="pill">Cobertura</span>
              <strong>{metrics?.exercises.length || 0}</strong>
              <p>exercício(s) com carga numérica aproveitável</p>
            </article>
            <article className="metrics-stat-card">
              <span className="pill">Maior carga</span>
              <strong>{selectedSeries ? formatLoad(peakLoad) : '—'}</strong>
              <p>{selectedSeries ? `pico registrado em ${selectedSeries.exerciseName}` : 'selecione um exercício'}</p>
            </article>
          </section>

          {selectedSeries ? (
            <>
              <section className="metrics-chart-panel">
                <div className="metrics-chart-header">
                  <div>
                    <span className="eyebrow">Progressão de carga</span>
                    <h2>{selectedSeries.exerciseName}</h2>
                  </div>
                  <span className="result-count">{selectedSeries.points.length} ponto(s) no gráfico</span>
                </div>
                <div className="metrics-chart-wrap">
                  <svg
                    className="metrics-chart"
                    viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                    role="img"
                    aria-label={`Gráfico de progressão de carga de ${selectedSeries.exerciseName}`}
                  >
                    <line
                      x1={chartPadding.left}
                      y1={chartHeight - chartPadding.bottom}
                      x2={chartWidth - chartPadding.right}
                      y2={chartHeight - chartPadding.bottom}
                      className="chart-axis"
                    />
                    <line
                      x1={chartPadding.left}
                      y1={chartPadding.top}
                      x2={chartPadding.left}
                      y2={chartHeight - chartPadding.bottom}
                      className="chart-axis"
                    />
                    <polyline fill="none" points={buildChartPoints(selectedSeries.points)} className="chart-line" />
                    {selectedSeries.points.map((point, index) => {
                      const coordinates = chartCoordinates[index] || [0, 0]
                      const x = coordinates[0]
                      const y = coordinates[1]

                      return (
                        <g key={`${point.weekNumber}-${point.sessionName}-${point.rawLoad}`}>
                          <circle cx={x} cy={y} r="5" className="chart-point" />
                          <text x={x} y={y - 12} textAnchor="middle" className="chart-label">
                            {formatLoad(point.numericLoad)}
                          </text>
                          <text
                            x={x}
                            y={chartHeight - 12}
                            textAnchor="middle"
                            className="chart-week-label"
                          >
                            S{point.weekNumber}
                          </text>
                        </g>
                      )
                    })}
                  </svg>
                </div>
              </section>

              <section className="metrics-table-panel">
                <div className="section-heading">
                  <div>
                    <h2>Pontos usados no gráfico</h2>
                    <p>Registro por semana e sessão para conferir a origem de cada carga.</p>
                  </div>
                </div>
                <div className="exercise-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Semana</th>
                        <th>Treino</th>
                        <th>Dia</th>
                        <th>Carga</th>
                        <th>Observações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedSeries.points.map((point) => (
                        <tr key={`${point.weekNumber}-${point.sessionName}-${point.rawLoad}`}>
                          <td>Semana {point.weekNumber}</td>
                          <td>{point.sessionName}</td>
                          <td>{dayLabels[point.dayOfWeek] || point.dayOfWeek}</td>
                          <td>{point.rawLoad}</td>
                          <td>{point.notes || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          ) : (
            <div className="empty-state">
              <h2>Sem progressão numérica disponível</h2>
              <p>Este planejamento ainda não possui exercícios com carga em formato numérico simples.</p>
            </div>
          )}

          <section className="metrics-ignored-panel">
            <div className="section-heading">
              <div>
                <h2>Cargas ignoradas</h2>
                <p>Valores textuais não entram no gráfico para evitar leituras incorretas.</p>
              </div>
              <span className="result-count">{metrics?.ignoredLoads.length || 0} carga(s) fora do gráfico</span>
            </div>
            {metrics && metrics.ignoredLoads.length > 0 ? (
              <div className="metrics-ignored-list">
                {metrics.ignoredLoads.map((item) => (
                  <article
                    className="metrics-ignored-card"
                    key={`${item.exerciseName}-${item.weekNumber}-${item.sessionName}-${item.rawLoad}`}
                  >
                    <strong>{item.exerciseName}</strong>
                    <span>
                      Semana {item.weekNumber} · {item.sessionName}
                    </span>
                    <p>{item.rawLoad}</p>
                    <small>{item.reason}</small>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state compact">Nenhuma carga foi descartada nesta análise.</div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
