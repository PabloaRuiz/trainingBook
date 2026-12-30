import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import { Layout } from './components/Layout'
import { applyTheme, readTheme } from './theme'

describe('tema do aparelho', () => {
  afterEach(() => {
    localStorage.removeItem('trainingbook.theme')
    applyTheme('dark')
  })

  it('começa no escuro e alterna para cinza salvando a preferência', async () => {
    applyTheme()
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<div>Planos</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(document.documentElement.dataset.theme).toBe('dark')
    await user.click(screen.getByRole('button', { name: 'Usar tema cinza' }))
    expect(document.documentElement.dataset.theme).toBe('gray')
    expect(readTheme()).toBe('gray')
    expect(localStorage.getItem('trainingbook.theme')).toBe('gray')

    await user.click(screen.getByRole('button', { name: 'Usar tema escuro' }))
    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('trainingbook.theme')).toBe('dark')
  })
})
