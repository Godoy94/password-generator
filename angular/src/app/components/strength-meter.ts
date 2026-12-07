import { Component, computed, input } from '@angular/core';
import { Strength } from '../password/password';

const COLORS = ['bg-red-500', 'bg-orange-500', 'bg-amber-400', 'bg-lime-500', 'bg-emerald-500'];

@Component({
  selector: 'app-strength-meter',
  template: `
    <div class="flex flex-col gap-2">
      <div class="flex items-center justify-between text-sm">
        <span id="forca-titulo" class="font-medium text-slate-300">Força</span>
        <span class="font-semibold text-white" data-testid="strength-label">{{ strength()?.label ?? '—' }}</span>
      </div>
      <div
        role="meter"
        aria-labelledby="forca-titulo"
        aria-valuemin="0"
        aria-valuemax="4"
        [attr.aria-valuenow]="score() < 0 ? 0 : score()"
        [attr.aria-valuetext]="strength() ? strength()!.label + ', cerca de ' + bits() + ' bits de entropia' : 'Sem senha'"
        class="grid grid-cols-5 gap-1.5"
      >
        @for (color of colors; track color; let index = $index) {
          <span class="h-2 rounded-full transition-colors" [class]="index <= score() ? colors[score()] : 'bg-white/15'"></span>
        }
      </div>
      @if (strength()) {
        <p class="text-xs text-slate-400">Cerca de {{ bits() }} bits de entropia</p>
      }
    </div>
  `,
})
export class StrengthMeter {
  readonly strength = input<Strength | null>(null);
  readonly bits = input(0);
  protected readonly colors = COLORS;
  protected readonly score = computed(() => this.strength()?.score ?? -1);
}
