import { useEffect, useState } from 'react'
import { readThemeChoice, setThemeChoice, subscribeTheme, type ThemeChoice } from '../theme'

const options: { id: ThemeChoice; label: string }[] = [
  { id: 'light', label: 'Claro' },
  { id: 'dark', label: 'Escuro' },
  { id: 'system', label: 'Sistema' },
]

export function ThemeSwitch() {
  const [choice, setChoice] = useState<ThemeChoice>(() => readThemeChoice())

  useEffect(() => subscribeTheme(() => setChoice(readThemeChoice())), [])

  return (
    <div className="theme-switch" role="group" aria-label="Aparência">
      {options.map((option) => (
        <button
          key={option.id}
          className={choice === option.id ? 'theme-option active' : 'theme-option'}
          type="button"
          aria-pressed={choice === option.id}
          onClick={() => {
            setThemeChoice(option.id)
            setChoice(option.id)
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
