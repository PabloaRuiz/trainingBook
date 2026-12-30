import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PlanningsPage } from './PlanningsPage'

const plannings = [
  {
    id: 'p1',
    title: 'Hipertrofia',
    description: 'Ciclo principal',
    numberOfWeeks: 4,
    totalSessions: 8,
    completedSessions: 2,
    progressPercentage: 25,
    weeks: [],
  },
  {
    id: 'p2',
    title: 'Força',
    description: 'Foco em básicos',
    numberOfWeeks: 6,
    totalSessions: 12,
    completedSessions: 6,
    progressPercentage: 50,
    weeks: [],
  },
]

describe('PlanningsPage', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  it('filtra planejamentos por título', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(plannings), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <PlanningsPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Hipertrofia')).toBeInTheDocument()
    expect(screen.getByText('25% concluído')).toBeInTheDocument()
    await user.type(screen.getByRole('searchbox', { name: 'Buscar planejamentos' }), 'força')

    expect(screen.getByText('Força')).toBeInTheDocument()
    expect(screen.queryByText('Hipertrofia')).not.toBeInTheDocument()
  })

  it('cria, persiste a seleção e navega para treinos', async () => {
    const created = { ...plannings[0], id: 'new-id', title: 'Novo ciclo' }
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(created), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
    const user = userEvent.setup()

    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route path="/" element={<PlanningsPage />} />
          <Route path="/treinos" element={<div>Tela de treinos</div>} />
        </Routes>
      </MemoryRouter>,
    )

    await user.click(await screen.findByRole('button', { name: 'Novo planejamento' }))
    await user.type(screen.getByLabelText('Título'), 'Novo ciclo')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText('Tela de treinos')).toBeInTheDocument()
    expect(localStorage.getItem('trainingBook.selectedPlanningId')).toBe('new-id')
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(2))
  })

  it('edita e exclui um planejamento', async () => {
    const updated = { ...plannings[0], title: 'Hipertrofia atualizada' }
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify([plannings[0]]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(updated), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <PlanningsPage />
      </MemoryRouter>,
    )

    await user.click(await screen.findByRole('button', { name: 'Mais ações de Hipertrofia' }))
    await user.click(screen.getByRole('button', { name: 'Editar' }))
    await user.clear(screen.getByLabelText('Título'))
    await user.type(screen.getByLabelText('Título'), updated.title)
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText(updated.title)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: `Mais ações de ${updated.title}` }))
    await user.click(screen.getByRole('button', { name: 'Excluir' }))
    const dialog = screen.getByRole('dialog', { name: 'Excluir planejamento' })
    await user.click(within(dialog).getByRole('button', { name: 'Excluir' }))

    await waitFor(() => expect(screen.queryByText(updated.title)).not.toBeInTheDocument())
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/v1/plannings/p1',
      expect.objectContaining({ method: 'DELETE' }),
    )
  })
})
