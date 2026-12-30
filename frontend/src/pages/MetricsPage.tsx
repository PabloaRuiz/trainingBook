import { useEffect, useState } from 'react'
import { SelectSheet } from '../components/SelectSheet'
import { buildExerciseRecords } from '../local/history'
import { planningApi } from '../services/api'
import { planningSelection } from '../services/selection'
import type { LoadProgression, LoadProgressionExercise, Planning, TrainingMetrics } from '../types'

const dayLabels: Record<string, string> = {
  MONDAY: 'Segunda-feira',
  TUESDAY: 'Terça-feira',
  WEDNESDAY: 'Quarta-feira',
  THURSDAY: 'Quinta-feira',
  FRIDAY: 'Sexta-feira',
  SATURDAY: 'Sábado',
  SUNDAY: 'Domingo',
}

const chartWidth = 360
const chartHeight = 220
const chartPadding = { top: 28, right: 18, bottom: 36, left: 28 }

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
  const [trainingMetrics, setTrainingMetrics] = useState<TrainingMetrics | null>(null)
  const [selectedExercise, setSelectedExercise] = useState('')
  const [weekFrom, setWeekFrom] = useState(1)
  const [weekTo, setWeekTo] = useState(Number.POSITIVE_INFINITY)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [view, setView] = useState<'evolution' | 'records'>('evolution')
  const [recordQuery, setRecordQuery] = useState('')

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
      const [currentPlanning, currentMetrics, currentTrainingMetrics] = await Promise.all([
        planningApi.get(planningId),
        planningApi.getLoadProgression(planningId),
        planningApi.getTrainingMetrics(planningId),
      ])

      setPlanning(currentPlanning)
      setMetrics(currentMetrics)
      setTrainingMetrics(currentTrainingMetrics)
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
  const visiblePoints = selectedSeries?.points.filter((point) => point.weekNumber >= weekFrom && point.weekNumber <= weekTo) || []
  const chartCoordinates = selectedSeries ? buildChartCoordinates(visiblePoints) : []
  const peakLoad = visiblePoints.length ? Math.max(...visiblePoints.map((point) => point.numericLoad)) : 0
  const exerciseOptions = metrics?.exercises || []
  const exerciseWeekMetrics = trainingMetrics?.exerciseWeeks.filter((item) => item.exerciseName === selectedExercise && item.weekNumber >= weekFrom && item.weekNumber <= weekTo) || []
  const repetitionTrend = exerciseWeekMetrics

  if (loading) return <div className="empty-state">Carregando métricas...</div>

  const records = buildExerciseRecords(plannings).filter((record) =>
    record.name.toLowerCase().includes(recordQuery.trim().toLowerCase()),
  )

  return (
    <div className="metrics-screen">
      <div className="segmented" role="tablist" aria-label="Visão das métricas">
        <button
          className={view === 'evolution' ? 'segment selected' : 'segment'}
          type="button"
          role="tab"
          aria-selected={view === 'evolution'}
          onClick={() => setView('evolution')}
        >
          Evolução
        </button>
        <button
          className={view === 'records' ? 'segment selected' : 'segment'}
          type="button"
          role="tab"
          aria-selected={view === 'records'}
          onClick={() => setView('records')}
        >
          Recordes
        </button>
      </div>

      {view === 'records' ? (
        <section className="records-panel">
          <input
            className="search"
            type="search"
            aria-label="Buscar recordes"
            placeholder="Buscar exercício"
            value={recordQuery}
            onChange={(event) => setRecordQuery(event.target.value)}
          />
          {records.length === 0 ? (
            <div className="empty-state">
              <h2>Nenhum recorde ainda</h2>
              <p>Registre carga e repetições em Treinos para ver o maior peso, o 1RM estimado e o volume de cada exercício.</p>
            </div>
          ) : (
            <div className="record-list">
              {records.map((record) => (
                <article className="record-card" key={record.name}>
                  <header className="record-card-header">
                    <h2>{record.name}</h2>
                    <span className={`record-trend ${record.trend}`}>{trendLabel(record.trend)}</span>
                  </header>
                  <dl className="record-stats">
                    <div>
                      <dt>Maior carga</dt>
                      <dd>
                        {formatLoad(record.maxLoadKg)} kg
                        {record.maxLoadReps != null ? ` × ${record.maxLoadReps}` : ''}
                      </dd>
                    </div>
                    <div>
                      <dt>1RM estimado</dt>
                      <dd>{record.estimatedOneRm == null ? '—' : `${formatLoad(record.estimatedOneRm)} kg`}</dd>
                    </div>
                    <div>
                      <dt>Maior volume</dt>
                      <dd>{formatLoad(record.bestSessionVolume)} kg</dd>
                    </div>
                  </dl>
                  <p className="record-when">{record.whenLabel}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : (
      <>
      <div className="metrics-filters">
        <SelectSheet
          label="Selecionar planejamento"
          caption="Planejamento"
          value={planning?.id || ''}
          options={plannings.map((item) => ({ value: item.id, label: item.title }))}
          onChange={(planningId) => void changePlanning(planningId)}
        />
        <div className="metrics-filter-row">
          <SelectSheet
            label="Semana inicial"
            caption="De"
            value={String(weekFrom)}
            options={(planning?.weeks || []).map((week) => ({ value: String(week.weekNumber), label: `S${week.weekNumber}` }))}
            onChange={(value) => setWeekFrom(Number(value))}
          />
          <SelectSheet
            label="Semana final"
            caption="Até"
            value={String(Number.isFinite(weekTo) ? weekTo : planning?.numberOfWeeks || 1)}
            options={(planning?.weeks || []).map((week) => ({ value: String(week.weekNumber), label: `S${week.weekNumber}` }))}
            onChange={(value) => setWeekTo(Number(value))}
          />
        </div>
        <SelectSheet
          label="Selecionar exercício"
          caption="Exercício"
          value={selectedExercise}
          options={
            exerciseOptions.length > 0
              ? exerciseOptions.map((exercise) => ({ value: exercise.exerciseName, label: exercise.exerciseName }))
              : [{ value: '', label: 'Sem dados' }]
          }
          disabled={exerciseOptions.length === 0}
          onChange={setSelectedExercise}
        />
      </div>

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
              <strong>{visiblePoints.length > 0 ? formatLoad(peakLoad) : '—'}</strong>
              <p>{visiblePoints.length > 0 ? `pico registrado em ${selectedSeries?.exerciseName}` : 'sem carga nesse período'}</p>
            </article>
          </section>

          {selectedSeries ? (
            <>
              <section className="metrics-chart-panel">
                <div className="metrics-chart-header">
                  <div>
                    <span className="eyebrow">Carga média por semana</span>
                    <h2>{selectedSeries.exerciseName}</h2>
                  </div>
                  <span className="result-count">{visiblePoints.length} ponto(s) no período</span>
                </div>
                <div className="metrics-chart-wrap">
                  {visiblePoints.length === 0 ? (
                    <div className="empty-state compact">Sem registros de carga para este exercício e período.</div>
                  ) : (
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
                    <polyline fill="none" points={buildChartPoints(visiblePoints)} className="chart-line" />
                    {visiblePoints.map((point, index) => {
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
                  )}
                </div>
                <p className="chart-scroll-hint">Arraste para o lado para ver todas as semanas.</p>
              </section>

              <section className="metrics-table-panel">
                <div className="section-heading">
                  <div>
                    <h2>Pontos usados no gráfico</h2>
                    <p>O ponto usa a média das cargas das séries registradas naquela semana e sessão.</p>
                  </div>
                </div>
                <div className="metric-cards">
                  {visiblePoints.map((point) => (
                    <article className="metric-row-card" key={`${point.weekNumber}-${point.sessionName}-${point.rawLoad}`}>
                      <strong>{point.sessionName}</strong>
                      <span>Semana {point.weekNumber} · {dayLabels[point.dayOfWeek] || point.dayOfWeek}</span>
                      <span className="metric-row-value">{point.rawLoad.replace('.', ',')}</span>
                      {point.notes ? <small>{point.notes}</small> : null}
                    </article>
                  ))}
                </div>
              </section>
            </>
          ) : (
            <div className="empty-state">
              <h2>Sem progressão numérica disponível</h2>
              <p>Este planejamento ainda não possui exercícios com carga em formato numérico simples.</p>
            </div>
          )}

          <section className="metrics-table-panel">
            <div className="section-heading"><div><h2>Repetições por semana</h2><p>Execução comparada à meta prescrita para {selectedExercise || 'o exercício selecionado'}.</p></div></div>
            <div className="metric-cards">
              {repetitionTrend.map((item) => (
                <article className="metric-row-card" key={`${item.weekNumber}-${item.exerciseName}`}>
                  <strong>Semana {item.weekNumber}</strong>
                  <span>Meta {item.prescribedRepetitions} · feitas {item.executedRepetitions || '—'}</span>
                  <span className="metric-row-value">{item.repetitionAdherencePercentage === null ? '—' : `${formatLoad(item.repetitionAdherencePercentage)}%`}</span>
                </article>
              ))}
              {repetitionTrend.length === 0 && <p className="table-empty">Sem prescrição estruturada ou execução registrada neste período.</p>}
            </div>
          </section>

          <section className="metrics-table-panel">
            <div className="section-heading">
              <div>
                <h2>Volume e esforço — {selectedExercise || 'exercício'}</h2>
                <p>Volume soma carga × repetições e RPE é a média das séries informadas, somente para este exercício e período.</p>
              </div>
            </div>
            <div className="metric-cards">
              {exerciseWeekMetrics.map((item) => (
                <article className="metric-row-card" key={item.weekNumber}>
                  <strong>Semana {item.weekNumber}</strong>
                  <span>Séries {item.setsWithLoadAndRepetitions}/{item.prescribedSets} · reps {item.executedRepetitions}/{item.prescribedRepetitions}</span>
                  <span className="metric-row-value">
                    {item.recordedVolumeKg === null ? '—' : `${formatLoad(item.recordedVolumeKg)}${item.volumeMayBePartial ? ' (parcial)' : ''}`}
                  </span>
                  <span>
                    Aderência {item.repetitionAdherencePercentage === null ? '—' : `${formatLoad(item.repetitionAdherencePercentage)}%`}
                    {item.averageRpe === null ? '' : ` · RPE ${formatLoad(item.averageRpe)}`}
                    {` · ${item.setsWithRpe} registro(s) de RPE`}
                  </span>
                </article>
              ))}
            </div>
          </section>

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
      </>
      )}
    </div>
  )
}

function trendLabel(trend: 'up' | 'down' | 'stable' | 'new') {
  if (trend === 'up') return 'Subiu'
  if (trend === 'down') return 'Desceu'
  if (trend === 'stable') return 'Estável'
  return 'Novo'
}
