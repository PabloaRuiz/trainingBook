import type {
  Exercise,
  ExerciseInput,
  ManualSessionInput,
  Planning,
  PlanningInput,
  Session,
  SessionInput,
  WeekInput,
} from '../types'
import { buildLoadProgression, buildTrainingMetrics } from './metrics'
import {
  extractNumericLoad,
  formatPrescription,
  parseSpreadsheet,
  trimNumber,
  type ImportedExercise,
} from './spreadsheet'
import { clone, createWeeks, loadDatabase, newId, saveDatabase, withProgress } from './store'

type Json = Record<string, unknown>

export function installLocalBackend() {
  const current = window.fetch.bind(window)
  if ((window as Window & { __trainingbookLocal?: boolean }).__trainingbookLocal) return
  ;(window as Window & { __trainingbookLocal?: boolean }).__trainingbookLocal = true

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    const resolved = new URL(url, window.location.origin)
    const path = resolved.pathname
    if (resolved.origin !== window.location.origin || !path.startsWith('/v1/')) return current(input, init)
    try {
      return await handleLocalRequest(path, init?.method ?? 'GET', init?.body)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível concluir.'
      const status = /não encontrad/i.test(message) ? 404 : 400
      return jsonResponse({ message }, status)
    }
  }
}

async function handleLocalRequest(path: string, method: string, body: BodyInit | null | undefined) {
  const parts = path.split('/').filter(Boolean)
  const payload = await readJson(body)
  const file = body instanceof FormData ? body.get('file') : null

  if (parts[0] === 'v1' && parts[1] === 'auth') {
    return jsonResponse({
      accessToken: 'local',
      id: 'local',
      name: 'Neste aparelho',
      email: 'somente neste celular',
      user: { id: 'local', name: 'Neste aparelho', email: 'somente neste celular' },
    })
  }

  if (parts[1] !== 'plannings') throw new Error('Caminho não encontrado.')
  const planningId = parts[2]
  const database = loadDatabase()

  if (!planningId && method === 'GET') {
    return jsonResponse(database.plannings.map(withProgress))
  }
  if (!planningId && method === 'POST') {
    const created = createPlanning(payload as PlanningInput)
    database.plannings.unshift(created)
    saveDatabase(database)
    return jsonResponse(withProgress(created), 201)
  }

  const planning = database.plannings.find((item) => item.id === planningId)
  if (!planning) throw new Error('Planejamento não encontrado.')

  if (parts.length === 3 && method === 'GET') return jsonResponse(withProgress(clone(planning)))
  if (parts.length === 3 && method === 'PUT') {
    updatePlanning(planning, payload as PlanningInput)
    saveDatabase(database)
    return jsonResponse(withProgress(clone(planning)))
  }
  if (parts.length === 3 && method === 'DELETE') {
    database.plannings = database.plannings.filter((item) => item.id !== planningId)
    saveDatabase(database)
    return new Response(null, { status: 204 })
  }

  if (parts[3] === 'metrics' && parts[4] === 'load-progression') {
    return jsonResponse(buildLoadProgression(planning))
  }
  if (parts[3] === 'metrics' && parts[4] === 'training') {
    return jsonResponse(buildTrainingMetrics(planning))
  }
  if (parts[3] === 'spreadsheet-import' && parts[4] === 'preview' && method === 'POST') {
    return jsonResponse(await previewImport(planning, file))
  }
  if (parts[3] === 'spreadsheet-import' && method === 'POST') {
    await confirmImport(planning, file)
    saveDatabase(database)
    return jsonResponse(withProgress(clone(planning)))
  }
  if (parts[3] === 'sessions' && parts[4] === 'batch' && method === 'POST') {
    createManualSessions(planning, payload as ManualSessionInput)
    saveDatabase(database)
    return jsonResponse(withProgress(clone(planning)).weeks.flatMap((week) => week.sessions))
  }
  if (parts[3] === 'weeks' && parts[5] === undefined && method === 'PUT') {
    const week = requireWeek(planning, parts[4])
    week.phase = (payload as WeekInput).phase
    saveDatabase(database)
    return jsonResponse(clone(week))
  }
  if (parts[5] === 'sessions' && parts.length === 6 && method === 'POST') {
    const week = requireWeek(planning, parts[4])
    const session = createSession(payload as SessionInput)
    week.sessions.push(session)
    saveDatabase(database)
    return jsonResponse(clone(session), 201)
  }
  if (parts[5] === 'sessions' && parts[7] === 'completion' && method === 'PUT') {
    const session = requireSession(requireWeek(planning, parts[4]), parts[6])
    session.completed = Boolean((payload as { completed?: boolean }).completed)
    saveDatabase(database)
    return jsonResponse(clone(session))
  }
  if (parts[5] === 'sessions' && parts.length === 7 && method === 'PUT') {
    const session = requireSession(requireWeek(planning, parts[4]), parts[6])
    const input = payload as SessionInput
    session.name = requiredText(input.name, 'Dê um nome ao treino.')
    session.dayOfWeek = input.dayOfWeek
    saveDatabase(database)
    return jsonResponse(clone(session))
  }
  if (parts[5] === 'sessions' && parts.length === 7 && method === 'DELETE') {
    const week = requireWeek(planning, parts[4])
    const before = week.sessions.length
    week.sessions = week.sessions.filter((session) => session.id !== parts[6])
    if (week.sessions.length === before) throw new Error('Treino não encontrado.')
    saveDatabase(database)
    return new Response(null, { status: 204 })
  }
  if (parts[7] === 'exercises' && parts.length === 8 && method === 'POST') {
    const session = requireSession(requireWeek(planning, parts[4]), parts[6])
    const exercise = exerciseFromInput(payload as ExerciseInput)
    session.exercises.push(exercise)
    saveDatabase(database)
    return jsonResponse(clone(exercise), 201)
  }
  if (parts[7] === 'exercises' && parts.length === 9 && method === 'PUT') {
    const session = requireSession(requireWeek(planning, parts[4]), parts[6])
    const exercise = session.exercises.find((item) => item.id === parts[8])
    if (!exercise) throw new Error('Exercício não encontrado.')
    const input = payload as ExerciseInput
    exercise.name = requiredText(input.name, 'Dê um nome ao exercício.')
    exercise.sets = input.sets
    exercise.repetitions = input.repetitions
    exercise.notes = input.notes
    if (exercise.prescribedLoadKg == null) {
      const prescribed = leadingLoad(exercise.load)
      if (prescribed != null) exercise.prescribedLoadKg = prescribed
    }
    exercise.load = input.load
    if (input.executedSets) {
      exercise.executedSets = input.executedSets.map((set) => ({
        id: set.id && !set.id.startsWith('draft-') ? set.id : newId(),
        setNumber: set.setNumber,
        loadKg: numberOrNull(set.loadKg),
        repetitions: numberOrNull(set.repetitions),
        rpe: numberOrNull(set.rpe),
        notes: set.notes ?? null,
        avgHeartRate: numberOrNull(set.avgHeartRate),
        effortPercent: numberOrNull(set.effortPercent),
        zone: set.zone ?? null,
      }))
      const loads = exercise.executedSets
        .map((set) => set.loadKg)
        .filter((load): load is number => load != null)
      if (loads.length > 0) {
        const average = loads.reduce((sum, load) => sum + load, 0) / loads.length
        exercise.load = `${trimNumber(Math.round(average * 1000) / 1000)} kg`
      }
    }
    if (typeof input.completed === 'boolean') exercise.completed = input.completed
    if (typeof input.cardio === 'boolean') exercise.cardio = input.cardio
    if (input.category !== undefined) exercise.category = input.category
    saveDatabase(database)
    return jsonResponse(clone(exercise))
  }
  if (parts[7] === 'exercises' && parts.length === 9 && method === 'DELETE') {
    const session = requireSession(requireWeek(planning, parts[4]), parts[6])
    const before = session.exercises.length
    session.exercises = session.exercises.filter((exercise) => exercise.id !== parts[8])
    if (session.exercises.length === before) throw new Error('Exercício não encontrado.')
    saveDatabase(database)
    return new Response(null, { status: 204 })
  }

  throw new Error('Caminho não encontrado.')
}

function createPlanning(input: PlanningInput): Planning {
  const title = requiredText(input.title, 'O título é obrigatório.')
  if (title.length > 50) throw new Error('O título pode ter no máximo 50 caracteres.')
  if ((input.description || '').length > 200) throw new Error('A descrição pode ter no máximo 200 caracteres.')
  if (!input.numberOfWeeks || input.numberOfWeeks < 1 || input.numberOfWeeks > 52) {
    throw new Error('O planejamento precisa ter entre 1 e 52 semanas.')
  }
  return {
    id: newId(),
    title,
    description: input.description || '',
    numberOfWeeks: input.numberOfWeeks,
    totalSessions: 0,
    completedSessions: 0,
    progressPercentage: 0,
    weeks: createWeeks(input.numberOfWeeks),
  }
}

function updatePlanning(planning: Planning, input: PlanningInput) {
  const title = requiredText(input.title, 'O título é obrigatório.')
  if (title.length > 50) throw new Error('O título pode ter no máximo 50 caracteres.')
  if ((input.description || '').length > 200) throw new Error('A descrição pode ter no máximo 200 caracteres.')
  if (!input.numberOfWeeks || input.numberOfWeeks < 1 || input.numberOfWeeks > 52) {
    throw new Error('O planejamento precisa ter entre 1 e 52 semanas.')
  }
  planning.title = title
  planning.description = input.description || ''
  while (planning.weeks.length < input.numberOfWeeks) {
    planning.weeks.push({
      id: newId(),
      weekNumber: planning.weeks.length + 1,
      phase: 'ADAPTATION',
      sessions: [],
    })
  }
  planning.weeks = planning.weeks.slice(0, input.numberOfWeeks)
  planning.numberOfWeeks = input.numberOfWeeks
}

function createManualSessions(planning: Planning, input: ManualSessionInput) {
  if (!input.weekIds?.length) throw new Error('Escolha ao menos uma semana.')
  if (!input.exercises?.length) throw new Error('Inclua ao menos um exercício.')
  if (new Set(input.weekIds).size !== input.weekIds.length) throw new Error('As semanas não podem se repetir.')
  for (const weekId of input.weekIds) {
    const week = requireWeek(planning, weekId)
    const session = createSession(input)
    session.exercises = input.exercises.map(exerciseFromInput)
    week.sessions.push(session)
  }
}

function createSession(input: SessionInput): Session {
  return {
    id: newId(),
    name: requiredText(input.name, 'Dê um nome ao treino.'),
    dayOfWeek: input.dayOfWeek,
    completed: false,
    exercises: [],
  }
}

function exerciseFromInput(input: ExerciseInput): Exercise {
  return {
    id: newId(),
    name: requiredText(input.name, 'Dê um nome ao exercício.'),
    sets: input.sets,
    repetitions: input.repetitions,
    load: input.load,
    notes: input.notes,
    category: input.category ?? null,
    prescription: null,
    prescribedLoadKg: null,
    executedSets: [],
    cardio: Boolean(input.cardio),
  }
}

async function previewImport(planning: Planning, file: FormDataEntryValue | null) {
  const draft = await parseSpreadsheet(requireFile(file))
  const alerts = [...draft.alerts]
  const unrecognized = draft.sessions
    .flatMap((session) => session.exercises)
    .flatMap((exercise) => exercise.weekDetails)
    .filter((value) => value.trim() && extractNumericLoad(value) == null).length
  if (unrecognized > 0) {
    alerts.push(
      `${unrecognized} valor(es) semanal(is) da planilha antiga serão preservados nas observações, mas não entrarão na métrica de carga. Para corrigir, use o modelo XLSX atual e preencha carga e repetições executadas em colunas próprias. Se usar o formato antigo, registre valores como '80 kg x 8 reps'.`,
    )
  }
  return {
    compatible: draft.weeksFound === planning.numberOfWeeks,
    planningWeeks: planning.numberOfWeeks,
    weeksFound: draft.weeksFound,
    sessionCount: draft.sessions.length,
    exerciseCount: draft.sessions.reduce((sum, session) => sum + session.exercises.length, 0),
    alerts,
    sessions: draft.sessions.map((session) => ({
      name: session.name,
      dayOfWeek: session.dayOfWeek,
      exerciseCount: session.exercises.length,
      exercises: session.exercises.map((exercise) => ({
        name: exercise.name,
        category: exercise.category,
        prescription: formatPrescription(exercise),
        weekDetails: exercise.weekDetails,
        weeklySets: exercise.weeklySets,
      })),
    })),
  }
}

async function confirmImport(planning: Planning, file: FormDataEntryValue | null) {
  const draft = await parseSpreadsheet(requireFile(file))
  if (draft.weeksFound !== planning.numberOfWeeks) {
    throw new Error('A quantidade de semanas da planilha precisa ser a mesma do planejamento.')
  }
  planning.weeks.forEach((week, index) => {
    week.sessions = draft.sessions.map((template) => ({
      id: newId(),
      name: template.name,
      dayOfWeek: template.dayOfWeek,
      completed: false,
      exercises: template.exercises.map((exercise) => exerciseForWeek(exercise, index)),
    }))
  })
}

function exerciseForWeek(exercise: ImportedExercise, weekIndex: number): Exercise {
  if (exercise.weeklySets.length > 0) {
    const sets = exercise.weeklySets[weekIndex] ?? []
    const loads = sets.map((set) => set.loadKg).filter((load): load is number => load != null)
    const average = loads.length
      ? `${trimNumber(Math.round((loads.reduce((sum, load) => sum + load, 0) / loads.length) * 1000) / 1000)} kg`
      : null
    return {
      id: newId(),
      name: exercise.name,
      sets: exercise.prescribedSets,
      repetitions: positiveInt(exercise.prescribedRepetitions),
      load: average,
      notes: exercise.prescriptionNotes,
      category: exercise.category || null,
      prescription: formatPrescription(exercise),
      prescribedLoadKg: exercise.prescribedLoadKg,
      executedSets: sets.map((set) => ({ id: newId(), ...set })),
    }
  }
  const detail = exercise.weekDetails[weekIndex] ?? ''
  const notes = [
    exercise.category ? `Categoria: ${exercise.category.trim()}` : '',
    `Prescricao: ${formatPrescription(exercise).trim()}`,
    detail.trim() ? `Semana ${weekIndex + 1}: ${detail.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n')
  return {
    id: newId(),
    name: exercise.name,
    sets: null,
    repetitions: null,
    load: extractNumericLoad(detail),
    notes,
    category: exercise.category || null,
    prescription: exercise.prescribedRepetitions,
    prescribedLoadKg: null,
    executedSets: [],
  }
}

function requireFile(file: FormDataEntryValue | null): File {
  if (!(file instanceof File)) throw new Error('Escolha um arquivo .xlsx.')
  return file
}

function requireWeek(planning: Planning, weekId: string) {
  const week = planning.weeks.find((item) => item.id === weekId)
  if (!week) throw new Error('Semana não encontrada.')
  return week
}

function requireSession(week: Planning['weeks'][number], sessionId: string) {
  const session = week.sessions.find((item) => item.id === sessionId)
  if (!session) throw new Error('Treino não encontrado.')
  return session
}

function requiredText(value: string | null | undefined, message: string) {
  const text = (value ?? '').trim()
  if (!text) throw new Error(message)
  return text
}

function leadingLoad(value: string | null | undefined) {
  if (!value) return null
  const match = value.trim().match(/^(\d+(?:[.,]\d+)?)/)
  if (!match) return null
  const parsed = Number(match[1].replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : null
}

function numberOrNull(value: number | null | undefined) {
  return value == null || Number.isNaN(value) ? null : value
}

function positiveInt(value: string | null) {
  if (!value || !/^\d+$/.test(value.trim())) return null
  const parsed = Number(value.trim())
  return parsed > 0 ? parsed : null
}

async function readJson(body: BodyInit | null | undefined): Promise<Json> {
  if (!body || body instanceof FormData) return {}
  if (typeof body === 'string') return JSON.parse(body) as Json
  return {}
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
