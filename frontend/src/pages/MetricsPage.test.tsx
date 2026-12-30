import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MetricsPage } from './MetricsPage'

const planning = {
  id: 'p1',
  title: 'Ciclo de força',
  description: '',
  numberOfWeeks: 2,
  totalSessions: 2,
  completedSessions: 1,
  progressPercentage: 50,
  weeks: [
    { id: 'w1', weekNumber: 1, phase: 'BASE', sessions: [] },
    { id: 'w2', weekNumber: 2, phase: 'BASE', sessions: [] },
  ],
}

const metrics = {
  planningId: 'p1',
  exercises: [
    {
      exerciseName: 'Agachamento',
      points: [
        {
          weekNumber: 1,
          sessionName: 'Treino A',
          dayOfWeek: 'MONDAY',
          rawLoad: '100 kg',
          numericLoad: 100,
          unit: 'kg',
          notes: 'Semana 1',
        },
        {
          weekNumber: 2,
          sessionName: 'Treino B',
          dayOfWeek: 'WEDNESDAY',
          rawLoad: '102,5 kg',
          numericLoad: 102.5,
          unit: 'kg',
          notes: 'Semana 2',
        },
      ],
    },
    {
      exerciseName: 'Supino',
      points: [
        {
          weekNumber: 1,
          sessionName: 'Treino C',
          dayOfWeek: 'FRIDAY',
          rawLoad: '80 kg',
          numericLoad: 80,
          unit: 'kg',
          notes: 'Semana 1',
        },
      ],
    },
  ],
  ignoredLoads: [
    {
      exerciseName: 'Remada',
      weekNumber: 1,
      sessionName: 'Treino A',
      rawLoad: 'RPE 8',
      reason: 'Carga sem valor numerico',
    },
  ],
}

describe('MetricsPage', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  it('carrega métricas e permite alternar o exercício exibido', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify([planning]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(planning), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(metrics), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ planningId: 'p1', weeks: [{
          weekNumber: 1,
          prescribedSets: 3,
          setsWithLoadAndRepetitions: 2,
          recordedVolumeKg: 480,
          volumeMayBePartial: true,
          averageRpe: 8.5,
          setsWithRpe: 2,
          prescribedRepetitions: 24,
          executedRepetitions: 16,
          repetitionAdherencePercentage: 66.67,
        }], exerciseWeeks: [
          { weekNumber: 1, exerciseName: 'Agachamento', prescribedRepetitions: 24, executedRepetitions: 16, repetitionAdherencePercentage: 66.67, prescribedSets: 3, setsWithLoadAndRepetitions: 2, recordedVolumeKg: 480, volumeMayBePartial: true, averageRpe: 8.5, setsWithRpe: 2 },
          { weekNumber: 1, exerciseName: 'Supino', prescribedRepetitions: 20, executedRepetitions: 18, repetitionAdherencePercentage: 90, prescribedSets: 2, setsWithLoadAndRepetitions: 2, recordedVolumeKg: 900, volumeMayBePartial: false, averageRpe: 7.5, setsWithRpe: 2 },
        ] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )

    render(<MetricsPage />)

    expect(await screen.findByRole('img', { name: /Agachamento/i })).toBeInTheDocument()
    expect(screen.getByText('50%')).toBeInTheDocument()
    expect(screen.getByText('Treino A')).toBeInTheDocument()
    expect(screen.getByText('RPE 8')).toBeInTheDocument()
    expect(screen.getByText('480 (parcial)')).toBeInTheDocument()
    expect(screen.getByText('66,7%')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Semana final' }))
    await user.click(screen.getByRole('option', { name: 'S1' }))
    expect(screen.getByText('1 ponto(s) no período')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Selecionar exercício' }))
    await user.click(screen.getByRole('option', { name: 'Supino' }))

    expect(await screen.findByRole('img', { name: /Supino/i })).toBeInTheDocument()
    expect(screen.getByText('Treino C')).toBeInTheDocument()
    expect(screen.getByText('80 kg')).toBeInTheDocument()
    expect(screen.getByText('900')).toBeInTheDocument()
    expect(screen.getByText(/RPE 7,5/)).toBeInTheDocument()
    expect(screen.queryByText('480 (parcial)')).not.toBeInTheDocument()
  })
})
