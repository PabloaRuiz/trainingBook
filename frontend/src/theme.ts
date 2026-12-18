export type ThemeChoice = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'trainingbook.theme'
const THEME_EVENT = 'trainingbook:theme'

const THEME_COLOR: Record<ResolvedTheme, string> = {
  light: '#f3eee6',
  dark: '#2c2e32',
}

export function readThemeChoice(): ThemeChoice {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored === 'light' || stored === 'dark' || stored === 'system') return stored
  return 'system'
}

export function resolveTheme(choice: ThemeChoice): ResolvedTheme {
  if (choice === 'light' || choice === 'dark') return choice
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function applyTheme(choice: ThemeChoice = readThemeChoice()) {
  const theme = resolveTheme(choice)
  document.documentElement.dataset.theme = theme
  document.documentElement.dataset.themeChoice = choice
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
}

export function setThemeChoice(choice: ThemeChoice) {
  localStorage.setItem(STORAGE_KEY, choice)
  applyTheme(choice)
  window.dispatchEvent(new Event(THEME_EVENT))
}

export function subscribeTheme(listener: () => void) {
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const onSystemChange = () => {
    if (readThemeChoice() === 'system') applyTheme('system')
    listener()
  }
  media.addEventListener('change', onSystemChange)
  window.addEventListener(THEME_EVENT, listener)
  window.addEventListener('storage', listener)
  return () => {
    media.removeEventListener('change', onSystemChange)
    window.removeEventListener(THEME_EVENT, listener)
    window.removeEventListener('storage', listener)
  }
}
