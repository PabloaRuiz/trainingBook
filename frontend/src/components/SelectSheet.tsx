import { useState } from 'react'
import { Modal } from './Modal'

export type SelectOption = {
  value: string
  label: string
}

export function SelectSheet({
  label,
  value,
  options,
  onChange,
  disabled = false,
  hideLabel = false,
  caption,
}: {
  label: string
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  disabled?: boolean
  hideLabel?: boolean
  caption?: string
}) {
  const [open, setOpen] = useState(false)
  const selected = options.find((option) => option.value === value)

  return (
    <div className="select-field">
      {!hideLabel && <span className="control-label">{caption || label}</span>}
      <button
        className="select-chip"
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        disabled={disabled || options.length === 0}
        onClick={() => setOpen(true)}
      >
        <span>{selected?.label || '—'}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 10l5 5 5-5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
        </svg>
      </button>
      {open && (
        <Modal title={label} onClose={() => setOpen(false)}>
          <div className="select-options" role="listbox" aria-label={label}>
            {options.map((option) => {
              const active = option.value === value
              return (
                <button
                  key={option.value}
                  className={active ? 'select-option selected' : 'select-option'}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(option.value)
                    setOpen(false)
                  }}
                >
                  <span>{option.label}</span>
                  {active ? (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        d="M5 12.5l4.2 4.2L19 7"
                        fill="none"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2.2"
                      />
                    </svg>
                  ) : null}
                </button>
              )
            })}
          </div>
        </Modal>
      )}
    </div>
  )
}
