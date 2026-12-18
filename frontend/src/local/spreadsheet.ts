import * as XLSX from 'xlsx'

export type ImportedSet = {
  setNumber: number
  loadKg: number | null
  repetitions: number | null
  rpe: number | null
  notes: string | null
}

export type ImportedExercise = {
  name: string
  category: string
  prescribedSets: number | null
  prescribedRepetitions: string
  prescribedLoadKg: number | null
  prescriptionNotes: string | null
  weekDetails: string[]
  weeklySets: ImportedSet[][]
}

export type ImportedSession = {
  name: string
  dayOfWeek: string
  exercises: ImportedExercise[]
}

export type SpreadsheetDraft = {
  weeksFound: number
  sessions: ImportedSession[]
  alerts: string[]
}

const WEEK_HEADER = /^SEMANA\s+\d+$/
const DAYS: [string, string][] = [
  ['SEGUNDA-FEIRA', 'MONDAY'],
  ['SEGUNDA FEIRA', 'MONDAY'],
  ['TERCA-FEIRA', 'TUESDAY'],
  ['TERCA FEIRA', 'TUESDAY'],
  ['QUARTA-FEIRA', 'WEDNESDAY'],
  ['QUARTA FEIRA', 'WEDNESDAY'],
  ['QUINTA-FEIRA', 'THURSDAY'],
  ['QUINTA FEIRA', 'THURSDAY'],
  ['SEXTA-FEIRA', 'FRIDAY'],
  ['SEXTA FEIRA', 'FRIDAY'],
  ['SABADO', 'SATURDAY'],
  ['DOMINGO', 'SUNDAY'],
]

const REQUIRED = [
  'DIA',
  'SESSAO',
  'CATEGORIA',
  'EXERCICIO',
  'SERIES PRESCRITAS',
  'REPETICOES PRESCRITAS',
  'CARGA PRESCRITA (KG)',
  'NOTAS DA PRESCRICAO',
  'SEMANA',
  'SERIE',
  'CARGA EXECUTADA (KG)',
  'REPETICOES EXECUTADAS',
  'RPE',
  'OBSERVACOES DA EXECUCAO',
]

export async function parseSpreadsheet(file: File): Promise<SpreadsheetDraft> {
  if (!file.name.toLowerCase().endsWith('.xlsx')) {
    throw new Error('Envie um arquivo .xlsx.')
  }
  if (file.size <= 0) throw new Error('A planilha está vazia.')
  if (file.size > 5 * 1024 * 1024) throw new Error('A planilha pode ter no máximo 5 MB.')

  const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' })
  const sheet = workbook.Sheets[workbook.SheetNames[0]]
  if (!sheet) throw new Error('A planilha não tem uma aba de treino.')
  const rows = XLSX.utils.sheet_to_json<(string | number)[]>(sheet, {
    header: 1,
    raw: false,
    defval: '',
  })
  const table = rows.map((row) => row.map((cell) => String(cell ?? '').trim()))
  const headerIndex = table.findIndex((row) => {
    const names = new Set(row.map(normalize))
    return names.has('DIA') && names.has('SESSAO') && names.has('EXERCICIO') && names.has('SERIES PRESCRITAS')
  })
  return headerIndex >= 0 ? parseStructured(table, headerIndex) : parseLegacy(table)
}

function parseStructured(table: string[][], headerIndex: number): SpreadsheetDraft {
  const header = table[headerIndex]
  const columns = new Map<string, number>()
  header.forEach((cell, index) => columns.set(normalize(cell), index))
  for (const name of REQUIRED) {
    if (!columns.has(name)) throw new Error(`Coluna obrigatória ausente: ${name}.`)
  }

  const sessions = new Map<string, { name: string; dayOfWeek: string; exercises: Map<string, StructuredExercise> }>()
  let maxWeek = 0

  for (let index = headerIndex + 1; index < table.length; index += 1) {
    const row = table[index]
    if (!row || row.every((cell) => !cell)) continue
    const excelRow = index + 1
    const dayText = cell(row, columns, 'DIA')
    const sessionName = cell(row, columns, 'SESSAO')
    const exerciseName = cell(row, columns, 'EXERCICIO')
    if (!dayText || !sessionName || !exerciseName) {
      throw invalid(excelRow, 'Dia, sessão e exercício são obrigatórios')
    }
    const day = resolveDay(dayText)
    if (!day) throw invalid(excelRow, `Dia da semana inválido: ${dayText}`)
    const week = integerCell(row, columns.get('SEMANA')!, excelRow, 'Semana')
    const setNumber = integerCell(row, columns.get('SERIE')!, excelRow, 'Série')
    const sets = integerCell(row, columns.get('SERIES PRESCRITAS')!, excelRow, 'Séries prescritas')
    if (week < 1 || setNumber < 1 || sets < 1) {
      throw invalid(excelRow, 'Semana, série e séries prescritas devem ser maiores que zero')
    }
    const prescriptionReps = cell(row, columns, 'REPETICOES PRESCRITAS')
    if (!prescriptionReps) throw invalid(excelRow, 'Repetições prescritas são obrigatórias')
    const prescribedLoad = decimalCell(row, columns.get('CARGA PRESCRITA (KG)')!, excelRow, 'Carga prescrita')
    if (prescribedLoad != null && prescribedLoad <= 0) throw invalid(excelRow, 'Carga prescrita deve ser maior que zero')
    if (prescribedLoad != null) validatePrecision(prescribedLoad, 3, excelRow, 'Carga prescrita')
    const load = decimalCell(row, columns.get('CARGA EXECUTADA (KG)')!, excelRow, 'Carga executada')
    const reps = optionalInteger(row, columns.get('REPETICOES EXECUTADAS')!, excelRow, 'Repetições executadas')
    const rpe = decimalCell(row, columns.get('RPE')!, excelRow, 'RPE')
    if ((load == null) !== (reps == null)) {
      throw invalid(excelRow, 'Carga e repetições executadas precisam ser preenchidas juntas')
    }
    if (load != null && load <= 0) throw invalid(excelRow, 'Carga executada deve ser maior que zero')
    if (load != null) validatePrecision(load, 3, excelRow, 'Carga executada')
    if (reps != null && reps < 1) throw invalid(excelRow, 'Repetições executadas devem ser maiores que zero')
    if (rpe != null && (rpe < 1 || rpe > 10)) throw invalid(excelRow, 'RPE deve ficar entre 1 e 10')
    if (rpe != null) validatePrecision(rpe, 1, excelRow, 'RPE')

    const category = cell(row, columns, 'CATEGORIA')
    const notes = cell(row, columns, 'NOTAS DA PRESCRICAO')
    const executionNotes = cell(row, columns, 'OBSERVACOES DA EXECUCAO')
    const sessionKey = `${day}|${sessionName.toLowerCase()}`
    const session = sessions.get(sessionKey) ?? { name: sessionName, dayOfWeek: day, exercises: new Map() }
    const exerciseKey = exerciseName.toLowerCase()
    let exercise = session.exercises.get(exerciseKey)
    if (!exercise) {
      exercise = {
        name: exerciseName,
        category,
        prescribedSets: sets,
        prescribedRepetitions: prescriptionReps,
        prescribedLoadKg: prescribedLoad,
        prescriptionNotes: notes,
        weeks: new Map(),
      }
      session.exercises.set(exerciseKey, exercise)
    } else if (
      exercise.category !== category ||
      exercise.prescribedSets !== sets ||
      exercise.prescribedRepetitions !== prescriptionReps ||
      exercise.prescribedLoadKg !== prescribedLoad ||
      exercise.prescriptionNotes !== notes
    ) {
      throw invalid(excelRow, 'A prescrição do exercício diverge entre suas linhas')
    }
    const weekSets = exercise.weeks.get(week) ?? new Map<number, ImportedSet>()
    if (weekSets.has(setNumber)) throw invalid(excelRow, 'Série duplicada para este exercício e semana')
    weekSets.set(setNumber, {
      setNumber,
      loadKg: load,
      repetitions: reps,
      rpe,
      notes: executionNotes || null,
    })
    exercise.weeks.set(week, weekSets)
    session.exercises.set(exerciseKey, exercise)
    sessions.set(sessionKey, session)
    maxWeek = Math.max(maxWeek, week)
  }

  if (sessions.size === 0) throw new Error('Planilha sem linhas de treino.')

  const imported: ImportedSession[] = []
  for (const session of sessions.values()) {
    const exercises: ImportedExercise[] = []
    for (const exercise of session.exercises.values()) {
      for (let week = 1; week <= maxWeek; week += 1) {
        if (!exercise.weeks.has(week)) {
          throw new Error(`Semana ${week} ausente para ${exercise.name}.`)
        }
      }
      const weeklySets: ImportedSet[][] = []
      for (let week = 1; week <= maxWeek; week += 1) {
        weeklySets.push([...exercise.weeks.get(week)!.values()].sort((left, right) => left.setNumber - right.setNumber))
      }
      exercises.push({
        name: exercise.name,
        category: exercise.category,
        prescribedSets: exercise.prescribedSets,
        prescribedRepetitions: exercise.prescribedRepetitions,
        prescribedLoadKg: exercise.prescribedLoadKg,
        prescriptionNotes: exercise.prescriptionNotes || null,
        weekDetails: [],
        weeklySets,
      })
    }
    if (exercises.length === 0) throw new Error('Cada sessão importada precisa ter ao menos um exercício.')
    imported.push({ name: session.name, dayOfWeek: session.dayOfWeek, exercises })
  }

  return { weeksFound: maxWeek, sessions: imported, alerts: [] }
}

type StructuredExercise = {
  name: string
  category: string
  prescribedSets: number
  prescribedRepetitions: string
  prescribedLoadKg: number | null
  prescriptionNotes: string
  weeks: Map<number, Map<number, ImportedSet>>
}

function parseLegacy(table: string[][]): SpreadsheetDraft {
  const sessions: ImportedSession[] = []
  const alerts: string[] = []
  let current: ImportedSession | null = null
  let header: { category: number; exercise: number; prescription: number; weeks: number[] } | null = null
  let anyWeek = false

  for (const row of table) {
    const first = row[0] ?? ''
    if (!first) continue
    const day = resolveDay(first)
    if (day) {
      if (current && header) sessions.push(current)
      current = { name: sessionName(first), dayOfWeek: day, exercises: [] }
      header = null
      continue
    }
    if (!current) continue
    if (!header) {
      header = legacyHeader(row)
      continue
    }
    if (!row[header.exercise] && !row[header.prescription]) continue
    const weekDetails = header.weeks.map((column) => row[column] ?? '')
    anyWeek = anyWeek || weekDetails.some((value) => value.trim())
    const name = row[header.exercise] ?? ''
    const prescription = row[header.prescription] ?? ''
    if (!name.trim()) throw new Error('A planilha precisa do nome do exercício.')
    if (!prescription.trim()) throw new Error('A planilha precisa da prescrição do exercício.')
    current.exercises.push({
      name,
      category: row[header.category] ?? '',
      prescribedSets: null,
      prescribedRepetitions: prescription,
      prescribedLoadKg: null,
      prescriptionNotes: null,
      weekDetails,
      weeklySets: [],
    })
  }
  if (current && header) sessions.push(current)
  if (sessions.length === 0) throw new Error('Não reconheci o formato da planilha.')
  const weeksFound = sessions[0]?.exercises[0]?.weekDetails.length ?? 0
  if (weeksFound === 0) throw new Error('A planilha precisa ter colunas de semana.')
  if (!anyWeek) {
    alerts.push(
      'As colunas de semanas estão vazias. Preencha a carga e as repetições executadas em cada série que realizou; sem esses valores, as métricas de execução ficarão sem dados.',
    )
  }
  return { weeksFound, sessions, alerts }
}

function legacyHeader(row: string[]) {
  const columns = new Map<string, number>()
  row.forEach((cellValue, index) => {
    const name = normalize(cellValue)
    if (name) columns.set(name, index)
  })
  const category = columns.get('CATEGORIA')
  const exercise = columns.get('EXERCICIO')
  const prescription = columns.get('PRESCRICAO')
  if (category == null || exercise == null || prescription == null) {
    throw new Error('Não reconheci o formato da planilha.')
  }
  const weeks = [...columns.entries()]
    .filter(([name]) => WEEK_HEADER.test(name))
    .sort((left, right) => weekNumber(left[0]) - weekNumber(right[0]))
    .map(([, index]) => index)
  if (weeks.length === 0) throw new Error('A planilha precisa ter colunas de semana.')
  return { category, exercise, prescription, weeks }
}

function cell(row: string[], columns: Map<string, number>, name: string) {
  return row[columns.get(name) ?? -1] ?? ''
}

function integerCell(row: string[], column: number, excelRow: number, label: string) {
  const value = optionalInteger(row, column, excelRow, label)
  if (value == null) throw invalid(excelRow, `${label} é obrigatório`)
  return value
}

function optionalInteger(row: string[], column: number, excelRow: number, label: string) {
  const raw = row[column] ?? ''
  if (!raw.trim()) return null
  const parsed = Number(raw.replace(',', '.'))
  if (!Number.isInteger(parsed)) throw invalid(excelRow, `${label} deve ser um número inteiro`)
  return parsed
}

function decimalCell(row: string[], column: number, excelRow: number, label: string) {
  const raw = row[column] ?? ''
  if (!raw.trim()) return null
  const parsed = Number(raw.replace(',', '.'))
  if (!Number.isFinite(parsed)) throw invalid(excelRow, `${label} deve ser um número`)
  return parsed
}

function validatePrecision(value: number, maxScale: number, excelRow: number, label: string) {
  const text = String(value)
  const [whole, fraction = ''] = text.split('.')
  const trimmed = fraction.replace(/0+$/, '')
  if (trimmed.length > maxScale || whole.replace('-', '').length > 5) {
    throw invalid(excelRow, `${label} excede a precisão suportada`)
  }
}

function invalid(row: number, message: string) {
  return new Error(`Linha ${row}: ${message}.`)
}

function normalize(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim()
}

function resolveDay(value: string) {
  const normalized = normalize(value)
  return DAYS.find(([name]) => normalized.startsWith(name))?.[1] ?? null
}

function sessionName(header: string) {
  const parts = header.split(':')
  if (parts.length > 1 && parts.slice(1).join(':').trim()) return parts.slice(1).join(':').trim()
  return header.trim()
}

function weekNumber(header: string) {
  return Number(header.replace(/^SEMANA\s+/, ''))
}

const WEEKLY_LOAD = /^\s*(?:carga\s*[:=]\s*)?(\d+(?:[.,]\d+)?)\s*(kg)?(?:\s*(?:x|×|\||;|,)\s*.*)?$/i

export function extractNumericLoad(weeklyDetail: string | null | undefined) {
  if (!weeklyDetail || !weeklyDetail.trim()) return null
  const match = WEEKLY_LOAD.exec(weeklyDetail.trim())
  if (!match) return null
  return match[1].replace(',', '.') + (match[2] ? ' kg' : '')
}

export function formatPrescription(exercise: ImportedExercise) {
  if (exercise.prescribedSets == null) return exercise.prescribedRepetitions || ''
  let text = `${exercise.prescribedSets} x ${exercise.prescribedRepetitions}`
  if (exercise.prescribedLoadKg != null) text += ` @ ${trimNumber(exercise.prescribedLoadKg)} kg`
  if (exercise.prescriptionNotes) text += ` — ${exercise.prescriptionNotes}`
  return text
}

export function trimNumber(value: number) {
  return String(value).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')
}
