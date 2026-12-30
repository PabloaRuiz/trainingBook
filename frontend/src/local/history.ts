import type { CardioZone, Exercise, ExecutedSet, Planning, Week } from '../types'

export type PreviousRecord = {
  exercise: Exercise
  planningTitle: string
  weekNumber: number
}

export type ExerciseRecord = {
  name: string
  maxLoadKg: number
  maxLoadReps: number | null
  estimatedOneRm: number | null
  bestSessionVolume: number
  bestSetVolume: number
  whenLabel: string
  trend: 'up' | 'down' | 'stable' | 'new'
}

const CARDIO_CATEGORY = /(cardio|aerob|condicionamento)/
const CARDIO_NAME = /(cardio|corrida|correr|zona 2|\bz2\b|esteira|bike|bicicleta|\bremo\b|ergometro|eliptico|caminhada|hiit)/

export function normalizeText(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

export function isCardioExercise(exercise: Pick<Exercise, 'name' | 'category' | 'cardio'>) {
  if (exercise.cardio) return true
  const category = normalizeText(exercise.category || '')
  if (CARDIO_CATEGORY.test(category)) return true
  return CARDIO_NAME.test(normalizeText(exercise.name))
}

export function epleyOneRm(loadKg: number, repetitions: number | null) {
  if (repetitions == null || repetitions <= 1) return null
  return Math.round(loadKg * (1 + repetitions / 30) * 10) / 10
}

export function formatPreviousSet(set: ExecutedSet | undefined, cardio: boolean) {
  if (!set) return null
  if (cardio) {
    const parts = [
      set.avgHeartRate != null ? `${trimNumber(set.avgHeartRate)} bpm` : null,
      set.effortPercent != null ? `${trimNumber(set.effortPercent)}%` : null,
      set.zone || null,
    ].filter(Boolean)
    return parts.length ? `Anterior: ${parts.join(' · ')}` : null
  }
  if (set.loadKg == null || set.repetitions == null) return null
  return `Anterior: ${trimNumber(set.loadKg)} kg × ${set.repetitions}`
}

export function findPreviousRecord(
  plannings: Planning[],
  currentPlanningId: string,
  currentWeekNumber: number,
  exerciseName: string,
): PreviousRecord | null {
  const current = plannings.find((planning) => planning.id === currentPlanningId)
  if (current) {
    const earlierWeeks = [...current.weeks]
      .filter((week) => week.weekNumber < currentWeekNumber)
      .sort((a, b) => b.weekNumber - a.weekNumber)
    const immediate = earlierWeeks.find((week) => week.weekNumber === currentWeekNumber - 1)
    const fromImmediate = immediate ? findInWeek(current, immediate, exerciseName) : null
    if (fromImmediate) return fromImmediate
    for (const week of earlierWeeks) {
      if (week.weekNumber === currentWeekNumber - 1) continue
      const found = findInWeek(current, week, exerciseName)
      if (found) return found
    }
  }

  for (const planning of plannings) {
    if (planning.id === currentPlanningId) continue
    const weeks = [...planning.weeks].sort((a, b) => b.weekNumber - a.weekNumber)
    for (const week of weeks) {
      const found = findInWeek(planning, week, exerciseName)
      if (found) return found
    }
  }
  return null
}

export function previousSetFor(record: PreviousRecord | null, setNumber: number) {
  if (!record) return undefined
  const sets = record.exercise.executedSets ?? []
  return sets.find((set) => set.setNumber === setNumber) || sets.find(hasStrengthResult) || sets.find(hasCardioResult)
}

export function buildExerciseRecords(plannings: Planning[]): ExerciseRecord[] {
  const grouped = new Map<string, SessionHit[]>()

  for (const planning of plannings) {
    for (const week of planning.weeks) {
      for (const session of week.sessions) {
        for (const exercise of session.exercises) {
          if (isCardioExercise(exercise)) continue
          const sets = (exercise.executedSets ?? []).filter(hasStrengthResult)
          if (sets.length === 0) continue
          const key = normalizeText(exercise.name)
          const hits = grouped.get(key) ?? []
          hits.push({
            name: exercise.name,
            planningTitle: planning.title,
            weekNumber: week.weekNumber,
            sets,
          })
          grouped.set(key, hits)
        }
      }
    }
  }

  return [...grouped.values()]
    .map((hits) => toRecord(hits))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}

type SessionHit = {
  name: string
  planningTitle: string
  weekNumber: number
  sets: ExecutedSet[]
}

function toRecord(hits: SessionHit[]): ExerciseRecord {
  let bestLoad = hits[0].sets[0]
  let bestSetVolume = 0
  let bestSessionVolume = 0
  let whenLabel = `${hits[0].planningTitle} · Semana ${hits[0].weekNumber}`

  for (const hit of hits) {
    let sessionVolume = 0
    for (const set of hit.sets) {
      const load = set.loadKg ?? 0
      const reps = set.repetitions ?? 0
      const volume = load * reps
      sessionVolume += volume
      if (volume > bestSetVolume) bestSetVolume = volume
      if (
        set.loadKg != null &&
        (bestLoad.loadKg == null ||
          set.loadKg > bestLoad.loadKg ||
          (set.loadKg === bestLoad.loadKg && (set.repetitions ?? 0) > (bestLoad.repetitions ?? 0)))
      ) {
        bestLoad = set
        whenLabel = `${hit.planningTitle} · Semana ${hit.weekNumber}`
      }
    }
    if (sessionVolume > bestSessionVolume) bestSessionVolume = sessionVolume
  }

  const last = hits[hits.length - 1]
  const previous = hits[hits.length - 2]
  const lastMax = maxLoad(last.sets)
  const previousMax = previous ? maxLoad(previous.sets) : null
  const trend =
    previousMax == null || lastMax == null
      ? 'new'
      : lastMax > previousMax + 0.05
        ? 'up'
        : lastMax < previousMax - 0.05
          ? 'down'
          : 'stable'

  return {
    name: hits[0].name,
    maxLoadKg: bestLoad.loadKg ?? 0,
    maxLoadReps: bestLoad.repetitions,
    estimatedOneRm: bestLoad.loadKg != null ? epleyOneRm(bestLoad.loadKg, bestLoad.repetitions) : null,
    bestSessionVolume,
    bestSetVolume,
    whenLabel,
    trend,
  }
}

function findInWeek(planning: Planning, week: Week, exerciseName: string): PreviousRecord | null {
  const exercise = week.sessions
    .flatMap((session) => session.exercises)
    .find((item) => normalizeText(item.name) === normalizeText(exerciseName))
  if (!exercise) return null
  const sets = exercise.executedSets ?? []
  if (!sets.some((set) => hasStrengthResult(set) || hasCardioResult(set))) return null
  return { exercise, planningTitle: planning.title, weekNumber: week.weekNumber }
}

function hasStrengthResult(set: ExecutedSet) {
  return set.loadKg != null && set.repetitions != null
}

function hasCardioResult(set: ExecutedSet) {
  return set.avgHeartRate != null || set.effortPercent != null || Boolean(set.zone)
}

function maxLoad(sets: ExecutedSet[]) {
  const loads = sets.map((set) => set.loadKg).filter((load): load is number => load != null)
  return loads.length ? Math.max(...loads) : null
}

function trimNumber(value: number) {
  return Number.isInteger(value) ? String(value) : String(value).replace('.', ',')
}

export const cardioZones: CardioZone[] = ['Z1', 'Z2', 'Z3', 'Z4', 'Z5']
