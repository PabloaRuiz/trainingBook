import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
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

describe('TrainingPage', () => {
  afterEach(() => vi.restoreAllMocks())

  it('carrega o planejamento selecionado e exibe seus exercícios', async () => {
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

    render(<TrainingPage />)

    expect((await screen.findAllByText('Agachamento')).length).toBeGreaterThan(0)
    expect(screen.getByDisplayValue('Base')).toBeInTheDocument()
    expect(screen.getByText('Segunda-feira')).toBeInTheDocument()
  })

  it('abre o formulário para adicionar exercício', async () => {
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
    const user = userEvent.setup()

    render(<TrainingPage />)

    await user.click(await screen.findByRole('button', { name: '+ Adicionar exercício' }))
    expect(screen.getByRole('dialog', { name: 'Novo exercício' })).toBeInTheDocument()
  })

  it('pede confirmação antes de excluir exercício', async () => {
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
    const user = userEvent.setup()

    render(<TrainingPage />)

    await user.click(await screen.findByRole('button', { name: 'Excluir Agachamento' }))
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

    render(<TrainingPage />)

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

    render(<TrainingPage />)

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
