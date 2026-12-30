export interface Exercise {
  id: string
  name: string
  sets: number | null
  repetitions: number | null
  load: string | null
  notes: string | null
  category: string | null
  prescription: string | null
  prescribedLoadKg: number | null
  executedSets: ExecutedSet[]
  completed?: boolean
  cardio?: boolean
}

export type CardioZone = 'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5'

export interface ExecutedSet {
  id: string
  setNumber: number
  loadKg: number | null
  repetitions: number | null
  rpe: number | null
  notes: string | null
  avgHeartRate?: number | null
  effortPercent?: number | null
  zone?: CardioZone | null
}

export interface Session {
  id: string
  name: string
  dayOfWeek: string
  completed: boolean
  exercises: Exercise[]
}

export interface Week {
  id: string
  weekNumber: number
  phase: PlanningPhase
  sessions: Session[]
}

export interface Planning {
  id: string
  title: string
  description: string
  numberOfWeeks: number
  totalSessions: number
  completedSessions: number
  progressPercentage: number
  weeks: Week[]
}

export interface AuthenticatedUser {
  id: string
  name: string
  email: string
}

export interface SpreadsheetImportExercisePreview {
  name: string
  category: string
  prescription: string
  weekDetails: string[]
  weeklySets: SpreadsheetImportSetPreview[][]
}

export interface SpreadsheetImportSetPreview {
  setNumber: number
  loadKg: number | null
  repetitions: number | null
  rpe: number | null
  notes: string | null
}

export interface SpreadsheetImportSessionPreview {
  name: string
  dayOfWeek: string
  exerciseCount: number
  exercises: SpreadsheetImportExercisePreview[]
}

export interface SpreadsheetImportPreview {
  compatible: boolean
  planningWeeks: number
  weeksFound: number
  sessionCount: number
  exerciseCount: number
  alerts: string[]
  sessions: SpreadsheetImportSessionPreview[]
}

export interface LoadProgressionPoint {
  weekNumber: number
  sessionName: string
  dayOfWeek: string
  rawLoad: string
  numericLoad: number
  unit: string | null
  notes: string | null
}

export interface LoadProgressionExercise {
  exerciseName: string
  points: LoadProgressionPoint[]
}

export interface IgnoredLoad {
  exerciseName: string
  weekNumber: number
  sessionName: string
  rawLoad: string
  reason: string
}

export interface LoadProgression {
  planningId: string
  exercises: LoadProgressionExercise[]
  ignoredLoads: IgnoredLoad[]
}

export interface TrainingMetricsWeek {
  weekNumber: number
  prescribedSets: number
  setsWithLoadAndRepetitions: number
  recordedVolumeKg: number | null
  volumeMayBePartial: boolean
  averageRpe: number | null
  setsWithRpe: number
  prescribedRepetitions: number
  executedRepetitions: number
  repetitionAdherencePercentage: number | null
}

export interface TrainingExerciseWeek {
  weekNumber: number
  exerciseName: string
  prescribedRepetitions: number
  executedRepetitions: number
  repetitionAdherencePercentage: number | null
  prescribedSets: number
  setsWithLoadAndRepetitions: number
  recordedVolumeKg: number | null
  volumeMayBePartial: boolean
  averageRpe: number | null
  setsWithRpe: number
}

export interface TrainingMetrics {
  planningId: string
  weeks: TrainingMetricsWeek[]
  exerciseWeeks: TrainingExerciseWeek[]
}

export interface AuthResponse {
  accessToken: string
  user: AuthenticatedUser
}

export type PlanningPhase = 'ADAPTATION' | 'BASE' | 'MAXIMUM'
export type PlanningInput = Pick<Planning, 'title' | 'description' | 'numberOfWeeks'>
export type WeekInput = Pick<Week, 'phase'>
export type SessionInput = Pick<Session, 'name' | 'dayOfWeek'>
export type ExerciseInput = Pick<Exercise, 'name' | 'sets' | 'repetitions' | 'load' | 'notes'> & {
  executedSets?: ExecutedSet[]
  completed?: boolean
  cardio?: boolean
  category?: string | null
}
export type ManualSessionInput = SessionInput & { weekIds: string[]; exercises: ExerciseInput[] }
export type AuthInput = { email: string; password: string }
export type RegisterInput = { name: string; email: string; password: string }
