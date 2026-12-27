import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Layout } from '../components/Layout'
import { TrainingPage } from './TrainingPage'

const planning = {
  id: 'p1',
  title: 'Ciclo de força',
  description: '',
  numberOfWeeks: 1,
  totalSessions: 1,
  completedSessions: 0,
  progressPercentage: 0,
  weeks: [
    {
      id: 'w1',
      weekNumber: 1,
      phase: 'BASE',
      sessions: [
        {
          id: 's1',
          name: 'Treino A',
          dayOfWeek: 'MONDAY',
          completed: false,
          exercises: [
            { id: 'e1', name: 'Agachamento', sets: 3, repetitions: 5, load: '100 kg', notes: '' },
          ],
        },
      ],
    },
  ],
}

const multiDayPlanning = {
  ...planning,
  totalSessions: 2,
  weeks: [
    {
      ...planning.weeks[0],
      sessions: [
        planning.weeks[0].sessions[0],
        {
          id: 's2',
          name: 'Treino B',
          dayOfWeek: 'WEDNESDAY',
          completed: true,
          exercises: [
            { id: 'e2', name: 'Supino', sets: 4, repetitions: 8, load: '60 kg', notes: '' },
          ],
        },
      ],
    },
  ],
}

function mockPlanning(data: typeof planning) {
  vi.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(
      new Response(JSON.stringify([data]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    .mockResolvedValueOnce(
      new Response(JSON.stringify(data), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
}

function renderTraining() {
  return render(
    <MemoryRouter initialEntries={['/treinos']}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="treinos" element={<TrainingPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

describe('TrainingPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-21T12:00:00'))
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('carrega o planejamento selecionado e exibe seus exercícios', async () => {
    mockPlanning(planning)
    const user = userEvent.setup()

    renderTraining()

    expect((await screen.findAllByText('Agachamento')).length).toBeGreaterThan(0)
    expect(screen.getByText('Segunda-feira')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Segunda-feira' })).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Terça-feira' })).not.toBeInTheDocument()

    await user.click(await screen.findByRole('button', { name: 'Planilha e fase' }))
    expect(screen.getByRole('button', { name: 'Fase da semana' })).toHaveTextContent('Base')
  })

  it('mostra só os dias com treino e troca a sessão ao escolher o dia', async () => {
    mockPlanning(multiDayPlanning)
    const user = userEvent.setup()

    renderTraining()

    expect(await screen.findByRole('tab', { name: 'Segunda-feira' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Quarta-feira, concluído' })).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Sexta-feira' })).not.toBeInTheDocument()
    expect(screen.getByText('Treino A')).toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: 'Quarta-feira, concluído' }))
    expect(screen.getByText('Treino B')).toBeInTheDocument()
    expect(screen.getByText('Supino')).toBeInTheDocument()
    expect(screen.queryByText('Agachamento')).not.toBeInTheDocument()
  })

  it('expande o exercício para registrar as séries', async () => {
    mockPlanning(planning)
    const user = userEvent.setup()

    renderTraining()

    expect(await screen.findByText('Agachamento')).toBeInTheDocument()
    expect(screen.queryByLabelText('Peso do Agachamento, série 1')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^Agachamento/ }))
    expect(screen.getByLabelText('Peso do Agachamento, série 1')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Salvar pesos' })).toBeInTheDocument()
  })

  it('abre o formulário para adicionar exercício', async () => {
    mockPlanning(planning)
    const user = userEvent.setup()

    renderTraining()

    await user.click(await screen.findByRole('button', { name: 'Adicionar exercício' }))
    expect(screen.getByRole('dialog', { name: 'Novo exercício' })).toBeInTheDocument()
  })

  it('pede confirmação antes de excluir exercício', async () => {
    mockPlanning(planning)
    const user = userEvent.setup()

    renderTraining()

    await user.click(await screen.findByRole('button', { name: 'Mais ações de Agachamento' }))
    await user.click(screen.getByRole('button', { name: 'Excluir Agachamento' }))
    expect(screen.getByRole('dialog', { name: 'Excluir exercício' })).toBeInTheDocument()
    expect(screen.getByText(/Excluir o exercício "Agachamento"/)).toBeInTheDocument()
  })

  it('marca a sessão como concluída', async () => {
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
        new Response(JSON.stringify({ ...planning.weeks[0].sessions[0], completed: true }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ...planning,
            completedSessions: 1,
            progressPercentage: 100,
            weeks: [
              {
                ...planning.weeks[0],
                sessions: [{ ...planning.weeks[0].sessions[0], completed: true }],
              },
            ],
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      )
    const user = userEvent.setup()

    renderTraining()

    await user.click(await screen.findByRole('button', { name: 'Marcar como concluído' }))
    expect(await screen.findByRole('button', { name: 'Treino feito' })).toBeInTheDocument()
  })

  it('gera prévia da planilha antes de importar', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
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
        new Response(
          JSON.stringify({
            compatible: true,
            planningWeeks: 1,
            weeksFound: 1,
            sessionCount: 1,
            exerciseCount: 2,
            alerts: [],
            sessions: [
              {
                name: 'Sessão importada',
                dayOfWeek: 'MONDAY',
                exerciseCount: 2,
                exercises: [
                  { name: 'Supino', category: 'EMPURRAR', prescription: '3x8' },
                  { name: 'Remada', category: 'PUXAR', prescription: '3x10' },
                ],
              },
            ],
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      )
    const user = userEvent.setup()
    const file = new File(['test'], 'planilha.xlsx', {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })

    renderTraining()

    await user.click(await screen.findByRole('button', { name: 'Planilha e fase' }))
    expect(await screen.findByRole('link', { name: 'Baixar modelo XLSX' })).toHaveAttribute('href', '/modelo-treino.xlsx')

    const input = (await screen.findByLabelText('Importar planilha')) as HTMLInputElement
    await user.upload(input, file)

    const dialog = await screen.findByRole('dialog', { name: 'Prévia da importação' })

    expect(dialog).toBeInTheDocument()
    expect(within(dialog).getByText('Sessão importada')).toBeInTheDocument()
    expect(within(dialog).getAllByText('2 exercícios').length).toBeGreaterThan(0)
    expect(within(dialog).getByText(/esta importação substituirá as sessões atuais/)).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog', { name: 'Prévia da importação' })).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })
})
