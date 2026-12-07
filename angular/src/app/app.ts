import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { StrengthMeter } from './components/strength-meter';
import {
  CHARSET_KEYS,
  CharsetKey,
  DEFAULT_OPTIONS,
  MAX_LENGTH,
  MIN_LENGTH,
  Options,
  charsetLabel,
  copyToClipboard,
  entropyBits,
  generatePassword,
  strengthOf,
  validateOptions,
} from './password/password';

type CopyState = 'idle' | 'copied' | 'failed';

function tryGenerate(options: Options): string {
  return validateOptions(options) ? '' : generatePassword(options);
}

@Component({
  selector: 'app-root',
  imports: [NgTemplateOutlet, StrengthMeter],
  templateUrl: './app.html',
})
export class App {
  protected readonly minLength = MIN_LENGTH;
  protected readonly maxLength = MAX_LENGTH;
  protected readonly charsets = CHARSET_KEYS.map((key) => ({ key, label: charsetLabel(key) }));

  protected readonly options = signal<Options>(DEFAULT_OPTIONS);
  protected readonly password = signal(tryGenerate(DEFAULT_OPTIONS));
  protected readonly copy = signal<CopyState>('idle');

  protected readonly error = computed(() => validateOptions(this.options()));
  protected readonly bits = computed(() => entropyBits(this.options()));
  protected readonly strength = computed(() => (this.error() ? null : strengthOf(this.bits())));

  private update(next: Options): void {
    this.options.set(next);
    this.password.set(tryGenerate(next));
    this.copy.set('idle');
  }

  protected setLength(event: Event): void {
    this.update({ ...this.options(), length: Number((event.target as HTMLInputElement).value) });
  }

  protected setCharset(key: CharsetKey | 'excludeAmbiguous', event: Event): void {
    this.update({ ...this.options(), [key]: (event.target as HTMLInputElement).checked });
  }

  protected regenerate(): void {
    this.password.set(tryGenerate(this.options()));
    this.copy.set('idle');
  }

  protected async copyPassword(): Promise<void> {
    this.copy.set((await copyToClipboard(this.password())) ? 'copied' : 'failed');
  }
}
