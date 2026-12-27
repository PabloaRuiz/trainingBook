export type ThemeName = 'dark' | 'gray'

const THEME_KEY = 'trainingbook.theme'

const THEME_COLOR: Record<ThemeName, string> = {
  dark: '#121212',
  gray: '#E5E7EB',
}

export function readTheme(): ThemeName {
  return localStorage.getItem(THEME_KEY) === 'gray' ? 'gray' : 'dark'
}

export function applyTheme(theme: ThemeName = readTheme()) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
}

export function saveTheme(theme: ThemeName) {
  localStorage.setItem(THEME_KEY, theme)
  applyTheme(theme)
}
