import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from '../App'
import { SPLASH_DURATION_MS, SPLASH_SESSION_KEY } from './SplashScreen'

describe('abertura do TrainingBook', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    sessionStorage.clear()
  })

  it('mostra o splash na abertura inicial da sessão', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    render(<App />)

    expect(await screen.findByRole('dialog', { name: 'Abertura do TrainingBook' })).toBeInTheDocument()
    expect(screen.getByText('Bem-vindo')).toBeInTheDocument()
    expect(screen.getByText('TRAININGBOOK')).toBeInTheDocument()
  })

  it('pula o splash ao tocar na tela', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    const user = userEvent.setup()

    render(<App />)
    await user.click(await screen.findByRole('dialog', { name: 'Abertura do TrainingBook' }))

    expect(screen.queryByRole('dialog', { name: 'Abertura do TrainingBook' })).not.toBeInTheDocument()
    expect(sessionStorage.getItem(SPLASH_SESSION_KEY)).toBe('1')
  })

  it('encerra o splash sozinho ao fim da animação', async () => {
    vi.useFakeTimers()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    render(<App />)
    expect(screen.getByRole('dialog', { name: 'Abertura do TrainingBook' })).toBeInTheDocument()

    await act(async () => {
      vi.advanceTimersByTime(SPLASH_DURATION_MS)
    })

    expect(screen.queryByRole('dialog', { name: 'Abertura do TrainingBook' })).not.toBeInTheDocument()
    expect(sessionStorage.getItem(SPLASH_SESSION_KEY)).toBe('1')
  })

  it('não repete o splash quando a sessão já exibiu a abertura', async () => {
    sessionStorage.setItem(SPLASH_SESSION_KEY, '1')
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    render(<App />)

    expect(screen.queryByRole('dialog', { name: 'Abertura do TrainingBook' })).not.toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Planos' })).toBeInTheDocument()
  })
})
