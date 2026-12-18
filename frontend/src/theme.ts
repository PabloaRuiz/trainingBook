const THEME_COLOR = '#f3eee6'

export function applyTheme() {
  document.documentElement.dataset.theme = 'light'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR)
}
