import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'
import { AMBIGUOUS } from './lib/password'

const password = () => screen.getByTestId('password').textContent ?? ''

describe('App', () => {
  it('já abre com uma senha de 16 caracteres muito forte', () => {
    render(<App />)
    expect(password()).toHaveLength(16)
    expect(screen.getByTestId('strength-label')).toHaveTextContent('Muito forte')
    expect(screen.getByRole('meter', { name: 'Força' })).toHaveAttribute('aria-valuenow', '4')
  })

  it('usa crypto.getRandomValues para gerar', async () => {
    const spy = vi.spyOn(globalThis.crypto, 'getRandomValues')
    const user = userEvent.setup()
    render(<App />)
    spy.mockClear()
    await user.click(screen.getByRole('button', { name: 'Gerar outra' }))
    expect(spy).toHaveBeenCalled()
    spy.mockRestore()
  })

  it('muda o tamanho pelo slider', () => {
    render(<App />)
    fireEvent.change(screen.getByLabelText('Tamanho'), { target: { value: '40' } })
    expect(password()).toHaveLength(40)
    expect(screen.getByLabelText('Tamanho')).toHaveAttribute('aria-valuetext', '40 caracteres')
  })

  it('gera só com os tipos marcados', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('switch', { name: 'Letras maiúsculas (A-Z)' }))
    await user.click(screen.getByRole('switch', { name: 'Letras minúsculas (a-z)' }))
    await user.click(screen.getByRole('switch', { name: 'Símbolos (!@#$%...)' }))
    expect(password()).toMatch(/^\d{16}$/)
    expect(screen.getByTestId('strength-label')).toHaveTextContent('Razoável')
  })

  it('avisa e bloqueia quando nenhum tipo está marcado', async () => {
    const user = userEvent.setup()
    render(<App />)
    for (const name of ['Letras maiúsculas (A-Z)', 'Letras minúsculas (a-z)', 'Números (0-9)', 'Símbolos (!@#$%...)']) {
      await user.click(screen.getByRole('switch', { name }))
    }
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha pelo menos um tipo de caractere.')
    expect(password()).toBe('Escolha as opções abaixo')
    expect(screen.getByRole('button', { name: 'Copiar' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Gerar outra' })).toBeDisabled()
    expect(screen.getByTestId('strength-label')).toHaveTextContent('—')

    await user.click(screen.getByRole('switch', { name: 'Números (0-9)' }))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(password()).toMatch(/^\d{16}$/)
  })

  it('tira os caracteres parecidos quando pedido', async () => {
    const user = userEvent.setup()
    render(<App />)
    fireEvent.change(screen.getByLabelText('Tamanho'), { target: { value: '64' } })
    await user.click(screen.getByRole('switch', { name: /Evitar caracteres parecidos/ }))
    expect([...password()].some((c) => AMBIGUOUS.includes(c))).toBe(false)
  })

  it('gera uma senha nova a cada clique', async () => {
    const user = userEvent.setup()
    render(<App />)
    const first = password()
    await user.click(screen.getByRole('button', { name: 'Gerar outra' }))
    expect(password()).not.toBe(first)
  })

  it('copia a senha e mostra a confirmação', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Copiar' }))
    expect(await screen.findByText('Senha copiada para a área de transferência.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copiada! ✓' })).toBeInTheDocument()
    await expect(navigator.clipboard.readText()).resolves.toBe(password())
  })

  it('explica quando não consegue copiar', async () => {
    const user = userEvent.setup()
    render(<App />)
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('negado'))
    await user.click(screen.getByRole('button', { name: 'Copiar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível copiar')
  })
})
