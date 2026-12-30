import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App } from '../App'
import { GUEST_KEY } from '../auth/guest'
import { SPLASH_SEEN_KEY } from '../components/SplashIntro'
import { AuthProvider } from '../context/AuthContext'

function mockPlans() {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    new Response(JSON.stringify([]), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

function renderApp() {
  localStorage.setItem(SPLASH_SEEN_KEY, '1')
  return render(
    <AuthProvider>
      <App />
    </AuthProvider>,
  )
}

describe('login do TrainingBook', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('mostra a tela de entrada quando ainda não há conta nem escolha de visitante', async () => {
    mockPlans()
    renderApp()

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Entrar com Google' })).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent('O login ainda não está configurado neste app.')
    expect(screen.getByRole('button', { name: 'Continuar sem conta' })).toBeEnabled()
  })

  it('entra no app sem conta e mantém os dados locais', async () => {
    mockPlans()
    localStorage.setItem('trainingbook.device.v1', JSON.stringify({ plannings: [{ id: 'keep' }] }))
    const user = userEvent.setup()
    renderApp()

    await user.click(await screen.findByRole('button', { name: 'Continuar sem conta' }))

    expect(await screen.findByRole('heading', { name: 'Planos' })).toBeInTheDocument()
    expect(localStorage.getItem(GUEST_KEY)).toBe('1')
    expect(localStorage.getItem('trainingbook.device.v1')).toContain('keep')
  })

  it('permite entrar depois, a partir da conta, se a pessoa continuou sem login', async () => {
    mockPlans()
    localStorage.setItem(GUEST_KEY, '1')
    const user = userEvent.setup()
    renderApp()

    await user.click(await screen.findByRole('button', { name: 'Conta' }))
    expect(screen.getByText('Sem conta')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument()
    expect(localStorage.getItem(GUEST_KEY)).toBeNull()
  })
})
