import type { Strength } from '../lib/password'

const colors = ['bg-red-500', 'bg-orange-500', 'bg-amber-400', 'bg-lime-500', 'bg-emerald-500']

export function StrengthMeter({ strength, bits }: { strength: Strength | null; bits: number }) {
  const score = strength?.score ?? -1
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-sm">
        <span id="forca-titulo" className="font-medium text-slate-300">Força</span>
        <span className="font-semibold text-white" data-testid="strength-label">{strength ? strength.label : '—'}</span>
      </div>
      <div
        role="meter"
        aria-labelledby="forca-titulo"
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={Math.max(score, 0)}
        aria-valuetext={strength ? `${strength.label}, cerca de ${bits} bits de entropia` : 'Sem senha'}
        className="grid grid-cols-5 gap-1.5"
      >
        {colors.map((color, index) => (
          <span key={color} className={`h-2 rounded-full transition-colors ${index <= score ? colors[score] : 'bg-white/15'}`} />
        ))}
      </div>
      {strength && <p className="text-xs text-slate-400">Cerca de {bits} bits de entropia</p>}
    </div>
  )
}
