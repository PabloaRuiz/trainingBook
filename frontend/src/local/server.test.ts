import { beforeEach, describe, expect, it } from 'vitest'
import { installLocalBackend } from './server'

describe('dados no aparelho', () => {
  beforeEach(() => {
    localStorage.clear()
    installLocalBackend()
  })

  it('guarda o peso da série e o treino feito depois de recarregar', async () => {
    const created = await (await fetch('/v1/plannings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Casa', description: '', numberOfWeeks: 2 }),
    })).json()

    const weekId = created.weeks[1].id
    const session = await (await fetch(`/v1/plannings/${created.id}/weeks/${weekId}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Treino A', dayOfWeek: 'MONDAY' }),
    })).json()

    const exercise = await (await fetch(`/v1/plannings/${created.id}/weeks/${weekId}/sessions/${session.id}/exercises`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Agachamento', sets: 3, repetitions: 8, load: '70 kg', notes: '' }),
    })).json()

    await fetch(`/v1/plannings/${created.id}/weeks/${weekId}/sessions/${session.id}/exercises/${exercise.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Agachamento',
        sets: 3,
        repetitions: 8,
        load: '70 kg',
        notes: '',
        completed: true,
        executedSets: [
          { id: 'draft-1', setNumber: 1, loadKg: 80, repetitions: 8, rpe: null, notes: null },
        ],
      }),
    })

    const stored = JSON.parse(localStorage.getItem('trainingbook.device.v1') || '{}')
    const saved = stored.plannings[0].weeks[1].sessions[0]
    expect(saved.exercises[0].executedSets[0].loadKg).toBe(80)
    expect(saved.exercises[0].completed).toBe(true)

    const reloaded = await (await fetch(`/v1/plannings/${created.id}`)).json()
    expect(reloaded.weeks[1].sessions[0].exercises[0].executedSets[0].loadKg).toBe(80)
    expect(reloaded.weeks[1].sessions[0].exercises[0].load).toBe('80 kg')
  })

  it('guarda FC, esforço e zona do cardio sem apagar séries antigas', async () => {
    const created = await (await fetch('/v1/plannings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Cardio', description: '', numberOfWeeks: 1 }),
    })).json()
    const weekId = created.weeks[0].id
    const session = await (await fetch(`/v1/plannings/${created.id}/weeks/${weekId}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Zona 2', dayOfWeek: 'TUESDAY' }),
    })).json()
    const exercise = await (await fetch(`/v1/plannings/${created.id}/weeks/${weekId}/sessions/${session.id}/exercises`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Esteira', sets: 1, repetitions: 1, load: '', notes: '', cardio: true }),
    })).json()

    await fetch(`/v1/plannings/${created.id}/weeks/${weekId}/sessions/${session.id}/exercises/${exercise.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Esteira',
        sets: 1,
        repetitions: 1,
        load: '',
        notes: '',
        cardio: true,
        executedSets: [{
          id: 'draft-c1',
          setNumber: 1,
          loadKg: null,
          repetitions: null,
          rpe: null,
          notes: null,
          avgHeartRate: 142,
          effortPercent: 70,
          zone: 'Z2',
        }],
      }),
    })

    const reloaded = await (await fetch(`/v1/plannings/${created.id}`)).json()
    const saved = reloaded.weeks[0].sessions[0].exercises[0]
    expect(saved.cardio).toBe(true)
    expect(saved.executedSets[0].avgHeartRate).toBe(142)
    expect(saved.executedSets[0].effortPercent).toBe(70)
    expect(saved.executedSets[0].zone).toBe('Z2')
  })

  it('não intercepta autenticação externa que também usa /v1/', async () => {
    try {
      const response = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp')
      const body = (await response.json().catch(() => null)) as { message?: string } | null
      expect(body?.message).not.toBe('Caminho não encontrado.')
    } catch (error) {
      expect(error).toBeInstanceOf(Error)
    }
  })
})
