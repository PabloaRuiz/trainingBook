import { beforeEach, describe, expect, it, vi } from 'vitest'
import { planningApi } from './api'

describe('planningApi', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('usa o caminho aninhado ao atualizar um exercício', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ id: 'e1' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    await planningApi.updateExercise('p1', 'w1', 's1', 'e1', {
      name: 'Supino',
      sets: 4,
      repetitions: 8,
      load: '80 kg',
      notes: '',
    })

    expect(fetchMock).toHaveBeenCalledWith(
      '/v1/plannings/p1/weeks/w1/sessions/s1/exercises/e1',
      expect.objectContaining({ method: 'PUT' }),
    )
  })

  it('aceita resposta sem conteúdo ao excluir', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }))

    await expect(planningApi.remove('p1')).resolves.toBeUndefined()
    expect(fetchMock).toHaveBeenCalledWith(
      '/v1/plannings/p1',
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('usa o endpoint de conclusão de sessão', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ id: 's1', completed: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    await planningApi.updateSessionCompletion('p1', 'w1', 's1', true)

    expect(fetchMock).toHaveBeenCalledWith(
      '/v1/plannings/p1/weeks/w1/sessions/s1/completion',
      expect.objectContaining({ method: 'PUT' }),
    )
  })

  it('busca as métricas de progressão de carga', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          planningId: 'p1',
          exercises: [],
          ignoredLoads: [],
        }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    )

    await planningApi.getLoadProgression('p1')

    expect(fetchMock).toHaveBeenCalledWith(
      '/v1/plannings/p1/metrics/load-progression',
      expect.objectContaining({
        headers: {
          'Content-Type': 'application/json',
        },
      }),
    )
  })

  it('envia o token Bearer quando a sessão estiver autenticada', async () => {
    localStorage.setItem('trainingBook.accessToken', 'token-teste')
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    await planningApi.list()

    expect(fetchMock).toHaveBeenCalledWith(
      '/v1/plannings',
      expect.objectContaining({
        headers: {
          Authorization: 'Bearer token-teste',
          'Content-Type': 'application/json',
        },
      }),
    )
  })
})
