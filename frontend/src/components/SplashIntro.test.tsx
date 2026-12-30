import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from '../App'
import { AuthProvider } from '../context/AuthContext'
import {
  SPLASH_FADE_MS,
  SPLASH_FALLBACK_MS,
  SPLASH_REDUCED_MS,
  SPLASH_SEEN_KEY,
  SPLASH_VIDEO_POSTER,
} from './SplashIntro'

function mockPlans() {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify([]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

function renderApp() {
  return render(
    <AuthProvider>
      <App />
    </AuthProvider>,
  )
}

describe('abertura do TrainingBook', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    localStorage.clear()
    sessionStorage.clear()
  })

  it('mostra o vídeo de abertura na primeira instalação', async () => {
    mockPlans()

    renderApp()

    expect(await screen.findByRole('dialog', { name: 'Abertura do TrainingBook' })).toBeInTheDocument()
    const video = document.querySelector('video.splash-video')
    expect(video).toBeInstanceOf(HTMLVideoElement)
    expect(video).toHaveAttribute('src', expect.stringContaining('splash-discobolo.mp4'))
    expect(video).toHaveAttribute('poster', SPLASH_VIDEO_POSTER)
    expect(video).toHaveAttribute('autoplay')
    expect(video).toHaveProperty('muted', true)
    expect(video).toHaveAttribute('playsinline')
    expect(video).not.toHaveAttribute('controls')
    expect(video).toHaveAttribute('aria-hidden', 'true')
    expect(video).toHaveAttribute('tabindex', '-1')
  })

  it('pula o splash ao tocar na tela', async () => {
    mockPlans()
    const user = userEvent.setup()

    renderApp()
    await user.click(await screen.findByRole('dialog', { name: 'Abertura do TrainingBook' }))

    expect(screen.queryByRole('dialog', { name: 'Abertura do TrainingBook' })).not.toBeInTheDocument()
    expect(localStorage.getItem(SPLASH_SEEN_KEY)).toBe('1')
  })

  it('faz o fade e revela o app quando o vídeo termina', async () => {
    vi.useFakeTimers()
    mockPlans()

    renderApp()
    const video = document.querySelector('video.splash-video')
    expect(video).toBeInstanceOf(HTMLVideoElement)

    fireEvent.ended(video as HTMLVideoElement)
    expect(screen.getByRole('dialog', { name: 'Abertura do TrainingBook' })).toHaveClass('splash-leaving')

    await act(async () => {
      vi.advanceTimersByTime(SPLASH_FADE_MS)
    })

    expect(screen.queryByRole('dialog', { name: 'Abertura do TrainingBook' })).not.toBeInTheDocument()
    expect(localStorage.getItem(SPLASH_SEEN_KEY)).toBe('1')
  })

  it('encerra o splash pelo timeout de segurança', async () => {
    vi.useFakeTimers()
    mockPlans()

    renderApp()
    expect(screen.getByRole('dialog', { name: 'Abertura do TrainingBook' })).toBeInTheDocument()

    await act(async () => {
      vi.advanceTimersByTime(SPLASH_FALLBACK_MS)
    })

    expect(screen.queryByRole('dialog', { name: 'Abertura do TrainingBook' })).not.toBeInTheDocument()
    expect(localStorage.getItem(SPLASH_SEEN_KEY)).toBe('1')
  })

  it('fecha o splash se o vídeo falhar', async () => {
    mockPlans()

    renderApp()
    const video = await screen.findByRole('dialog', { name: 'Abertura do TrainingBook' }).then(() =>
      document.querySelector('video.splash-video'),
    )
    expect(video).toBeInstanceOf(HTMLVideoElement)

    fireEvent.error(video as HTMLVideoElement)

    expect(screen.queryByRole('dialog', { name: 'Abertura do TrainingBook' })).not.toBeInTheDocument()
    expect(localStorage.getItem(SPLASH_SEEN_KEY)).toBe('1')
  })

  it('mostra só o Bem-vindo curto quando o movimento reduzido está ativo', async () => {
    vi.useFakeTimers()
    mockPlans()
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: query.includes('prefers-reduced-motion'),
          media: query,
          onchange: null,
          addEventListener: () => undefined,
          removeEventListener: () => undefined,
          addListener: () => undefined,
          removeListener: () => undefined,
          dispatchEvent: () => false,
        }) as MediaQueryList,
    )

    renderApp()

    expect(screen.getByText('Bem-vindo')).toBeInTheDocument()
    expect(document.querySelector('video.splash-video')).not.toBeInTheDocument()

    await act(async () => {
      vi.advanceTimersByTime(SPLASH_REDUCED_MS)
    })
    expect(screen.getByRole('dialog', { name: 'Abertura do TrainingBook' })).toHaveClass('splash-leaving')

    await act(async () => {
      vi.advanceTimersByTime(SPLASH_FADE_MS)
    })

    expect(screen.queryByRole('dialog', { name: 'Abertura do TrainingBook' })).not.toBeInTheDocument()
  })

  it('não repete o splash depois da primeira abertura, mesmo em outra sessão', async () => {
    localStorage.setItem(SPLASH_SEEN_KEY, '1')
    mockPlans()

    renderApp()

    expect(screen.queryByRole('dialog', { name: 'Abertura do TrainingBook' })).not.toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
  })
})
