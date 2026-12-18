import type {
  IgnoredLoad,
  LoadProgression,
  LoadProgressionPoint,
  Planning,
  TrainingExerciseWeek,
  TrainingMetrics,
  TrainingMetricsWeek,
} from '../types'

const SIMPLE_LOAD = /^\s*(\d+(?:[.,]\d+)?)\s*(kg)?\s*$/i

const DAY_ORDER: Record<string, number> = {
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
  SUNDAY: 7,
}

function round(value: number, scale: number) {
  const factor = 10 ** scale
  return Math.round((value + Number.EPSILON) * factor) / factor
}

function parseLoad(rawLoad: string | null) {
  if (!rawLoad || !rawLoad.trim()) return null
  const match = SIMPLE_LOAD.exec(rawLoad.trim())
  if (!match) return null
  return {
    value: Number(match[1].replace(',', '.')),
    unit: match[2] ? match[2].toLowerCase() : null,
  }
}

export function buildLoadProgression(planning: Planning): LoadProgression {
  const groups = new Map<string, { name: string; points: LoadProgressionPoint[] }>()
  const ignoredLoads: IgnoredLoad[] = []

  for (const week of planning.weeks) {
    for (const session of week.sessions) {
      for (const exercise of session.exercises) {
        const parsed = parseLoad(exercise.load)
        if (parsed) {
          const key = exercise.name.toLowerCase()
          const group = groups.get(key) ?? { name: exercise.name, points: [] }
          group.points.push({
            weekNumber: week.weekNumber,
            sessionName: session.name,
            dayOfWeek: session.dayOfWeek,
            rawLoad: exercise.load ?? '',
            numericLoad: parsed.value,
            unit: parsed.unit,
            notes: exercise.notes,
          })
          groups.set(key, group)
          continue
        }
        if (exercise.load && exercise.load.trim()) {
          ignoredLoads.push({
            exerciseName: exercise.name,
            weekNumber: week.weekNumber,
            sessionName: session.name,
            rawLoad: exercise.load,
            reason: 'Carga sem valor numérico',
          })
        }
      }
    }
  }

  const exercises = [...groups.values()]
    .map((group) => ({
      exerciseName: group.name,
      points: group.points.sort(
        (left, right) =>
          left.weekNumber - right.weekNumber ||
          left.sessionName.localeCompare(right.sessionName) ||
          (DAY_ORDER[left.dayOfWeek] ?? 0) - (DAY_ORDER[right.dayOfWeek] ?? 0),
      ),
    }))
    .sort((left, right) => left.exerciseName.localeCompare(right.exerciseName, 'pt-BR', { sensitivity: 'base' }))

  ignoredLoads.sort(
    (left, right) =>
      left.weekNumber - right.weekNumber ||
      left.sessionName.localeCompare(right.sessionName) ||
      left.exerciseName.localeCompare(right.exerciseName, 'pt-BR', { sensitivity: 'base' }),
  )

  return { planningId: planning.id, exercises, ignoredLoads }
}

function adherence(prescribed: number, executed: number) {
  if (prescribed === 0 || executed === 0) return null
  return round((executed * 100) / prescribed, 2)
}

export function buildTrainingMetrics(planning: Planning): TrainingMetrics {
  const weeks: TrainingMetricsWeek[] = []
  const exerciseWeeks: TrainingExerciseWeek[] = []

  for (const week of planning.weeks) {
    let prescribedSets = 0
    let executedSets = 0
    let rpeCount = 0
    let volume = 0
    let rpeSum = 0
    let prescribedRepetitions = 0
    let executedRepetitions = 0
    const byExercise = new Map<
      string,
      {
        prescribedRepetitions: number
        executedRepetitions: number
        prescribedSets: number
        setsWithLoadAndRepetitions: number
        volume: number
        rpeSum: number
        rpeCount: number
      }
    >()

    for (const session of week.sessions) {
      for (const exercise of session.exercises) {
        const sets = exercise.sets ?? 0
        prescribedSets += sets
        const bucket = byExercise.get(exercise.name) ?? {
          prescribedRepetitions: 0,
          executedRepetitions: 0,
          prescribedSets: 0,
          setsWithLoadAndRepetitions: 0,
          volume: 0,
          rpeSum: 0,
          rpeCount: 0,
        }
        if (exercise.sets != null && exercise.repetitions != null) {
          const prescribed = exercise.sets * exercise.repetitions
          prescribedRepetitions += prescribed
          bucket.prescribedRepetitions += prescribed
        }
        bucket.prescribedSets += sets
        for (const set of exercise.executedSets ?? []) {
          if (set.repetitions != null) {
            executedRepetitions += set.repetitions
            bucket.executedRepetitions += set.repetitions
          }
          if (set.loadKg != null && set.repetitions != null) {
            executedSets += 1
            const setVolume = set.loadKg * set.repetitions
            volume += setVolume
            bucket.volume += setVolume
            bucket.setsWithLoadAndRepetitions += 1
          }
          if (set.rpe != null) {
            rpeCount += 1
            rpeSum += set.rpe
            bucket.rpeCount += 1
            bucket.rpeSum += set.rpe
          }
        }
        byExercise.set(exercise.name, bucket)
      }
    }

    for (const [name, values] of byExercise) {
      exerciseWeeks.push({
        weekNumber: week.weekNumber,
        exerciseName: name,
        prescribedRepetitions: values.prescribedRepetitions,
        executedRepetitions: values.executedRepetitions,
        repetitionAdherencePercentage: adherence(values.prescribedRepetitions, values.executedRepetitions),
        prescribedSets: values.prescribedSets,
        setsWithLoadAndRepetitions: values.setsWithLoadAndRepetitions,
        recordedVolumeKg: values.setsWithLoadAndRepetitions === 0 ? null : round(values.volume, 2),
        volumeMayBePartial: values.setsWithLoadAndRepetitions < values.prescribedSets,
        averageRpe: values.rpeCount === 0 ? null : round(values.rpeSum / values.rpeCount, 2),
        setsWithRpe: values.rpeCount,
      })
    }

    weeks.push({
      weekNumber: week.weekNumber,
      prescribedSets,
      setsWithLoadAndRepetitions: executedSets,
      recordedVolumeKg: executedSets === 0 ? null : round(volume, 2),
      volumeMayBePartial: executedSets < prescribedSets,
      averageRpe: rpeCount === 0 ? null : round(rpeSum / rpeCount, 2),
      setsWithRpe: rpeCount,
      prescribedRepetitions,
      executedRepetitions,
      repetitionAdherencePercentage: adherence(prescribedRepetitions, executedRepetitions),
    })
  }

  return { planningId: planning.id, weeks, exerciseWeeks }
}

