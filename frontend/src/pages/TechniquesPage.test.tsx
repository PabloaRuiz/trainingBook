import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { TechniquesPage } from './TechniquesPage'

describe('TechniquesPage', () => {
  it('exibe técnicas avançadas adicionais na lista', () => {
    render(<TechniquesPage />)

    expect(screen.getByRole('button', { name: /Bi-set/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Tri-set/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Séries negativas/i })).toBeInTheDocument()
  })

  it('filtra técnicas e mostra o detalhe da selecionada', async () => {
    const user = userEvent.setup()

    render(<TechniquesPage />)

    await user.type(screen.getByRole('searchbox', { name: 'Buscar técnicas' }), 'rpe')

    expect(screen.getByRole('button', { name: /RPE/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Drop set/i })).not.toBeInTheDocument()
    expect(screen.getByText('O que é')).toBeInTheDocument()
    expect(screen.getByText(/Rating of Perceived Exertion/i)).toBeInTheDocument()
  })

  it('filtra uma técnica nova e mostra sua orientação prática', async () => {
    const user = userEvent.setup()

    render(<TechniquesPage />)

    await user.type(screen.getByRole('searchbox', { name: 'Buscar técnicas' }), 'negativas')

    expect(screen.getByRole('button', { name: /Séries negativas/i })).toBeInTheDocument()
    expect(screen.getByText(/retorne em 3 a 5 segundos/i)).toBeInTheDocument()
  })
})
