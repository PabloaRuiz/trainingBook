import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseSpreadsheet } from './spreadsheet'

describe('importação da planilha', () => {
  it('lê o modelo atual com sessões e semanas', async () => {
    const bytes = readFileSync(resolve('public/modelo-treino.xlsx'))
    const file = new File([bytes], 'modelo-treino.xlsx')
    const draft = await parseSpreadsheet(file)

    expect(draft.weeksFound).toBeGreaterThan(0)
    expect(draft.sessions.some((session) => session.name === 'Treino A')).toBe(true)
    expect(draft.sessions.flatMap((session) => session.exercises).some((exercise) => exercise.name === 'Agachamento')).toBe(
      true,
    )
    expect(draft.sessions[0]?.exercises[0]?.weeklySets.length).toBe(draft.weeksFound)
  })
})
