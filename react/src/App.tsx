import { useState } from 'react'
import { StrengthMeter } from './components/StrengthMeter'
import {
  CHARSET_KEYS,
  DEFAULT_OPTIONS,
  MAX_LENGTH,
  MIN_LENGTH,
  charsetLabel,
  copyToClipboard,
  entropyBits,
  generatePassword,
  strengthOf,
  validateOptions,
  type Options,
} from './lib/password'

type CopyState = 'idle' | 'copied' | 'failed'

function tryGenerate(options: Options): string {
  return validateOptions(options) ? '' : generatePassword(options)
}

export default function App() {
  const [options, setOptions] = useState<Options>(DEFAULT_OPTIONS)
  const [password, setPassword] = useState(() => tryGenerate(DEFAULT_OPTIONS))
  const [copy, setCopy] = useState<CopyState>('idle')

  const error = validateOptions(options)
  const bits = entropyBits(options)
  const strength = error ? null : strengthOf(bits)

  function update(next: Options) {
    setOptions(next)
    setPassword(tryGenerate(next))
    setCopy('idle')
  }

  function regenerate() {
    setPassword(tryGenerate(options))
    setCopy('idle')
  }

  async function handleCopy() {
    setCopy((await copyToClipboard(password)) ? 'copied' : 'failed')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-violet-950 to-slate-900 px-4 py-10 text-white">
      <main className="mx-auto flex max-w-xl flex-col gap-6">
        <header className="text-center">
          <p className="text-sm font-semibold uppercase tracking-widest text-violet-300">Versão React</p>
          <h1 className="mt-1 text-4xl font-bold sm:text-5xl">Gerador de Senhas 🔐</h1>
          <p className="mt-2 text-slate-300">Senhas fortes geradas no seu navegador. Nada é enviado para lugar nenhum.</p>
        </header>

        <section aria-labelledby="titulo-senha" className="flex flex-col gap-4 rounded-3xl bg-white/5 p-5 shadow-xl ring-1 ring-white/10 backdrop-blur">
          <h2 id="titulo-senha" className="sr-only">Senha gerada</h2>
          <div className="flex items-center gap-2 rounded-2xl bg-slate-950/70 p-4 ring-1 ring-white/10">
            <output
              aria-label="Senha gerada"
              data-testid="password"
              className={`min-h-8 flex-1 break-all font-mono text-xl tracking-wide sm:text-2xl ${password ? 'text-white' : 'text-slate-500'}`}
            >
              {password || 'Escolha as opções abaixo'}
            </output>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!password}
              className="rounded-xl bg-violet-500 px-4 py-3 font-semibold text-white shadow transition hover:bg-violet-400 focus:outline-none focus-visible:ring-4 focus-visible:ring-violet-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {copy === 'copied' ? 'Copiada! ✓' : 'Copiar'}
            </button>
            <button
              type="button"
              onClick={regenerate}
              disabled={Boolean(error)}
              className="rounded-xl bg-white/10 px-4 py-3 font-semibold text-white transition hover:bg-white/20 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Gerar outra
            </button>
          </div>
          <div aria-live="polite" className="min-h-5 text-sm">
            {copy === 'copied' && <p role="status" className="text-emerald-300">Senha copiada para a área de transferência.</p>}
            {copy === 'failed' && <p role="alert" className="text-amber-300">Não foi possível copiar. Selecione a senha e copie manualmente.</p>}
          </div>
          <StrengthMeter strength={strength} bits={bits} />
        </section>

        <form
          onSubmit={(e) => e.preventDefault()}
          aria-labelledby="titulo-opcoes"
          className="flex flex-col gap-5 rounded-3xl bg-white/5 p-5 shadow-xl ring-1 ring-white/10"
        >
          <h2 id="titulo-opcoes" className="text-lg font-semibold">Opções</h2>
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label htmlFor="tamanho" className="font-medium text-slate-200">Tamanho</label>
              <span className="rounded-lg bg-violet-500/20 px-2.5 py-0.5 font-mono font-semibold text-violet-200" aria-hidden="true">{options.length}</span>
            </div>
            <input
              id="tamanho"
              type="range"
              min={MIN_LENGTH}
              max={MAX_LENGTH}
              value={options.length}
              aria-valuetext={`${options.length} caracteres`}
              onChange={(e) => update({ ...options, length: Number(e.target.value) })}
              className="w-full accent-violet-400"
            />
            <div className="mt-1 flex justify-between text-xs text-slate-400" aria-hidden="true">
              <span>{MIN_LENGTH}</span>
              <span>{MAX_LENGTH}</span>
            </div>
          </div>

          <fieldset className="flex flex-col gap-3" aria-describedby={error ? 'erro-opcoes' : undefined}>
            <legend className="mb-2 font-medium text-slate-200">Usar na senha</legend>
            {CHARSET_KEYS.map((key) => (
              <Toggle key={key} id={`opcao-${key}`} label={charsetLabel(key)} checked={options[key]} onChange={(checked) => update({ ...options, [key]: checked })} />
            ))}
          </fieldset>
          {error && (
            <p id="erro-opcoes" role="alert" className="rounded-xl bg-red-500/15 px-4 py-3 text-sm font-medium text-red-200 ring-1 ring-red-400/40">
              {error}
            </p>
          )}

          <Toggle
            id="opcao-ambiguos"
            label="Evitar caracteres parecidos (I, l, 1, O, 0, o)"
            checked={options.excludeAmbiguous}
            onChange={(checked) => update({ ...options, excludeAmbiguous: checked })}
          />
        </form>

        <footer className="text-center text-xs text-slate-400">
          Usa <code className="rounded bg-white/10 px-1">crypto.getRandomValues</code>, o gerador aleatório seguro do navegador.
        </footer>
      </main>
    </div>
  )
}

function Toggle({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center justify-between gap-4 rounded-xl px-1 py-1">
      <span className="text-slate-200">{label}</span>
      <span className="relative inline-flex">
        <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="h-6 w-11 rounded-full bg-white/15 transition peer-checked:bg-violet-500 peer-focus-visible:ring-4 peer-focus-visible:ring-violet-300" aria-hidden="true" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" aria-hidden="true" />
      </span>
    </label>
  )
}
