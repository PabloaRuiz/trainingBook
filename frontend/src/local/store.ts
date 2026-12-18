import type { Planning, PlanningPhase, Session, Week } from '../types'

const STORAGE_KEY = 'trainingbook.device.v1'

export type DeviceDatabase = {
  plannings: Planning[]
}

export function loadDatabase(): DeviceDatabase {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return { plannings: [] }
  try {
    const parsed = JSON.parse(raw) as DeviceDatabase
    if (!parsed || !Array.isArray(parsed.plannings)) return { plannings: [] }
    return parsed
  } catch {
    return { plannings: [] }
  }
}

export function saveDatabase(database: DeviceDatabase) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(database))
}

export function newId() {
  return crypto.randomUUID()
}

export function withProgress(planning: Planning): Planning {
  const sessions = planning.weeks.flatMap((week) => week.sessions)
  const totalSessions = sessions.length
  const completedSessions = sessions.filter((session) => session.completed).length
  return {
    ...planning,
    totalSessions,
    completedSessions,
    progressPercentage: totalSessions === 0 ? 0 : Math.round((completedSessions * 100) / totalSessions),
  }
}

export function createWeeks(amount: number): Week[] {
  return Array.from({ length: amount }, (_, index) => ({
    id: newId(),
    weekNumber: index + 1,
    phase: 'ADAPTATION' as PlanningPhase,
    sessions: [] as Session[],
  }))
}

export function clone<T>(value: T): T {
  return structuredClone(value)
}
