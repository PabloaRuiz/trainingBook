import type {
  AuthResponse,
  AuthInput,
  Exercise,
  ExerciseInput,
  RegisterInput,
  LoadProgression,
  ManualSessionInput,
  Planning,
  PlanningInput,
  Session,
  SessionInput,
  SpreadsheetImportPreview,
  TrainingMetrics,
  Week,
  WeekInput,
} from '../types'
import { authSession } from './session'

const BASE_URL = '/v1/plannings'
const AUTH_BASE_URL = '/v1/auth'

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const isFormData = options?.body instanceof FormData
  const accessToken = authSession.getAccessToken()
  const response = await fetch(url, {
    ...options,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(options?.headers || {}),
    },
  })

  if (!response.ok) {
    if (response.status === 401 && !url.startsWith('/v1/auth/login') && !url.startsWith('/v1/auth/register')) {
      authSession.clear()
    }
    const rawMessage = await response.text()
    const message = (() => {
      try {
        const parsed = JSON.parse(rawMessage) as { message?: string }
        return parsed.message || rawMessage
      } catch {
        return rawMessage
      }
    })()
    throw new Error(message || `Falha na requisição (${response.status})`)
  }

  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  body: JSON.stringify(body),
})

const formData = (file: File): FormData => {
  const data = new FormData()
  data.append('file', file)
  return data
}

export const planningApi = {
  list: () => request<Planning[]>(BASE_URL),
  create: (input: PlanningInput) => request<Planning>(BASE_URL, json('POST', input)),
  get: (planningId: string) => request<Planning>(`${BASE_URL}/${planningId}`),
  update: (planningId: string, input: PlanningInput) =>
    request<Planning>(`${BASE_URL}/${planningId}`, json('PUT', input)),
  remove: (planningId: string) => request<void>(`${BASE_URL}/${planningId}`, { method: 'DELETE' }),
  updateWeek: (planningId: string, weekId: string, input: WeekInput) =>
    request<Week>(`${BASE_URL}/${planningId}/weeks/${weekId}`, json('PUT', input)),
  createSession: (planningId: string, weekId: string, input: SessionInput) =>
    request<Session>(`${BASE_URL}/${planningId}/weeks/${weekId}/sessions`, json('POST', input)),
  createManualSession: (planningId: string, input: ManualSessionInput) =>
    request<Session[]>(`${BASE_URL}/${planningId}/sessions/batch`, json('POST', input)),
  updateSession: (planningId: string, weekId: string, sessionId: string, input: SessionInput) =>
    request<Session>(
      `${BASE_URL}/${planningId}/weeks/${weekId}/sessions/${sessionId}`,
      json('PUT', input),
    ),
  updateSessionCompletion: (
    planningId: string,
    weekId: string,
    sessionId: string,
    completed: boolean,
  ) =>
    request<Session>(
      `${BASE_URL}/${planningId}/weeks/${weekId}/sessions/${sessionId}/completion`,
      json('PUT', { completed }),
    ),
  removeSession: (planningId: string, weekId: string, sessionId: string) =>
    request<void>(`${BASE_URL}/${planningId}/weeks/${weekId}/sessions/${sessionId}`, {
      method: 'DELETE',
    }),
  createExercise: (planningId: string, weekId: string, sessionId: string, input: ExerciseInput) =>
    request<Exercise>(
      `${BASE_URL}/${planningId}/weeks/${weekId}/sessions/${sessionId}/exercises`,
      json('POST', input),
    ),
  updateExercise: (
    planningId: string,
    weekId: string,
    sessionId: string,
    exerciseId: string,
    input: ExerciseInput,
  ) =>
    request<Exercise>(
      `${BASE_URL}/${planningId}/weeks/${weekId}/sessions/${sessionId}/exercises/${exerciseId}`,
      json('PUT', input),
    ),
  removeExercise: (planningId: string, weekId: string, sessionId: string, exerciseId: string) =>
    request<void>(
      `${BASE_URL}/${planningId}/weeks/${weekId}/sessions/${sessionId}/exercises/${exerciseId}`,
      { method: 'DELETE' },
    ),
  previewSpreadsheetImport: (planningId: string, file: File) =>
    request<SpreadsheetImportPreview>(`${BASE_URL}/${planningId}/spreadsheet-import/preview`, {
      method: 'POST',
      body: formData(file),
    }),
  importSpreadsheet: (planningId: string, file: File) =>
    request<Planning>(`${BASE_URL}/${planningId}/spreadsheet-import`, {
      method: 'POST',
      body: formData(file),
    }),
  getLoadProgression: (planningId: string) =>
    request<LoadProgression>(`${BASE_URL}/${planningId}/metrics/load-progression`),
  getTrainingMetrics: (planningId: string) =>
    request<TrainingMetrics>(`${BASE_URL}/${planningId}/metrics/training`),
}

export const authApi = {
  register: (input: RegisterInput) => request<AuthResponse>(`${AUTH_BASE_URL}/register`, json('POST', input)),
  login: (input: AuthInput) => request<AuthResponse>(`${AUTH_BASE_URL}/login`, json('POST', input)),
  me: () => request<AuthResponse['user']>(`${AUTH_BASE_URL}/me`),
}
