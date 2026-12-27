import { describe, expect, it } from 'vitest'
import type { Planning } from '../types'
import { buildExerciseRecords, epleyOneRm, findPreviousRecord, isCardioExercise } from './history'

function planning(id: string, title: string, weeks: Planning['weeks']): Planning {
  return {
    id,
    title,
    description: '',
    numberOfWeeks: weeks.length,
    totalSessions: 0,
    completedSessions: 0,
    progressPercentage: 0,
    weeks,
  }
}

describe('histórico e recordes', () => {
  it('prioriza a semana imediatamente anterior do mesmo plano', () => {
    const current = planning('p1', 'Atual', [
      {
        id: 'w1',
        weekNumber: 1,
        phase: 'BASE',
        sessions: [{
          id: 's1',
          name: 'A',
          dayOfWeek: 'MONDAY',
          completed: true,
          exercises: [{
            id: 'e1',
            name: 'Agachamento',
            sets: 1,
            repetitions: 5,
            load: '80 kg',
            notes: '',
            category: null,
            prescription: null,
            prescribedLoadKg: 80,
            executedSets: [{ id: 'x1', setNumber: 1, loadKg: 80, repetitions: 8, rpe: null, notes: null }],
          }],
        }],
      },
      { id: 'w2', weekNumber: 2, phase: 'BASE', sessions: [] },
    ])
    const older = planning('p0', 'Antigo', [{
      id: 'ow1',
      weekNumber: 1,
      phase: 'BASE',
      sessions: [{
        id: 'os1',
        name: 'A',
        dayOfWeek: 'MONDAY',
        completed: true,
        exercises: [{
          id: 'oe1',
          name: 'Agachamento',
          sets: 1,
          repetitions: 5,
          load: '60 kg',
          notes: '',
          category: null,
          prescription: null,
          prescribedLoadKg: 60,
          executedSets: [{ id: 'ox1', setNumber: 1, loadKg: 60, repetitions: 8, rpe: null, notes: null }],
        }],
      }],
    }])

    const found = findPreviousRecord([older, current], 'p1', 2, 'Agachamento')
    expect(found?.planningTitle).toBe('Atual')
    expect(found?.weekNumber).toBe(1)
    expect(found?.exercise.executedSets[0].loadKg).toBe(80)
  })

  it('calcula recorde, 1RM de Epley e tendência sem inventar dado vazio', () => {
    expect(epleyOneRm(100, 5)).toBe(116.7)
    expect(epleyOneRm(100, 1)).toBeNull()

    const data = planning('p1', 'Força', [
      {
        id: 'w1',
        weekNumber: 1,
        phase: 'BASE',
        sessions: [{
          id: 's1',
          name: 'A',
          dayOfWeek: 'MONDAY',
          completed: true,
          exercises: [{
            id: 'e1',
            name: 'Supino',
            sets: 1,
            repetitions: 5,
            load: '90 kg',
            notes: '',
            category: null,
            prescription: null,
            prescribedLoadKg: 90,
            executedSets: [{ id: 'a', setNumber: 1, loadKg: 90, repetitions: 5, rpe: null, notes: null }],
          }],
        }],
      },
      {
        id: 'w2',
        weekNumber: 2,
        phase: 'BASE',
        sessions: [{
          id: 's2',
          name: 'A',
          dayOfWeek: 'MONDAY',
          completed: true,
          exercises: [{
            id: 'e2',
            name: 'Supino',
            sets: 1,
            repetitions: 5,
            load: '100 kg',
            notes: '',
            category: null,
            prescription: null,
            prescribedLoadKg: 100,
            executedSets: [{ id: 'b', setNumber: 1, loadKg: 100, repetitions: 5, rpe: null, notes: null }],
          }],
        }],
      },
    ])

    const [record] = buildExerciseRecords([data])
    expect(record.maxLoadKg).toBe(100)
    expect(record.maxLoadReps).toBe(5)
    expect(record.estimatedOneRm).toBe(116.7)
    expect(record.bestSessionVolume).toBe(500)
    expect(record.whenLabel).toBe('Força · Semana 2')
    expect(record.trend).toBe('up')
  })

  it('reconhece cardio pela categoria ou pelo nome', () => {
    expect(isCardioExercise({ name: 'Supino', category: 'Peito', cardio: false })).toBe(false)
    expect(isCardioExercise({ name: 'Esteira', category: null })).toBe(true)
    expect(isCardioExercise({ name: 'Circuito', category: 'Cardio', cardio: false })).toBe(true)
    expect(isCardioExercise({ name: 'Remada', category: 'Costas' })).toBe(false)
    expect(isCardioExercise({ name: 'Qualquer', category: null, cardio: true })).toBe(true)
  })
})
