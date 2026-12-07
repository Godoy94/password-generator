export interface Options {
  length: number;
  upper: boolean;
  lower: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
}

export type CharsetKey = 'upper' | 'lower' | 'numbers' | 'symbols';

export const CHARSETS: Record<CharsetKey, string> = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  numbers: '0123456789',
  symbols: '!@#$%&*()-_=+[]{};:,.?/',
};

/** Caracteres que se confundem fácil quando alguém lê a senha. */
export const AMBIGUOUS = 'Il1O0o';

export const MIN_LENGTH = 4;
export const MAX_LENGTH = 64;

export const DEFAULT_OPTIONS: Options = {
  length: 16,
  upper: true,
  lower: true,
  numbers: true,
  symbols: true,
  excludeAmbiguous: false,
};

export const CHARSET_KEYS: CharsetKey[] = ['upper', 'lower', 'numbers', 'symbols'];

export type RandomInt = (max: number) => number;

/**
 * Número aleatório entre 0 e max-1 usando crypto.getRandomValues.
 * Descarta os valores do fim da faixa para não favorecer nenhum caractere (viés do módulo).
 */
export function secureRandomInt(max: number, source: Pick<Crypto, 'getRandomValues'> = globalThis.crypto): number {
  if (!Number.isInteger(max) || max <= 0 || max > 2 ** 32) throw new RangeError('max inválido');
  const limit = Math.floor(2 ** 32 / max) * max;
  const buffer = new Uint32Array(1);
  let value: number;
  do {
    source.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return value % max;
}

export function selectedCharsets(options: Options): string[] {
  return CHARSET_KEYS.filter((key) => options[key])
    .map((key) => (options.excludeAmbiguous ? [...CHARSETS[key]].filter((c) => !AMBIGUOUS.includes(c)).join('') : CHARSETS[key]))
    .filter((set) => set.length > 0);
}

export function validateOptions(options: Options): string | null {
  if (!CHARSET_KEYS.some((key) => options[key])) return 'Escolha pelo menos um tipo de caractere.';
  if (!Number.isInteger(options.length) || options.length < MIN_LENGTH || options.length > MAX_LENGTH) {
    return `O tamanho precisa ficar entre ${MIN_LENGTH} e ${MAX_LENGTH} caracteres.`;
  }
  return null;
}

/** Gera a senha garantindo pelo menos um caractere de cada tipo marcado. */
export function generatePassword(options: Options, randomInt: RandomInt = secureRandomInt): string {
  const error = validateOptions(options);
  if (error) throw new Error(error);

  const sets = selectedCharsets(options);
  const pool = sets.join('');
  const chars = sets.map((set) => set[randomInt(set.length)]);
  while (chars.length < options.length) chars.push(pool[randomInt(pool.length)]);

  // Fisher-Yates para os caracteres garantidos não ficarem sempre no começo
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export function poolSize(options: Options): number {
  return selectedCharsets(options).reduce((sum, set) => sum + set.length, 0);
}

/** Entropia em bits: tamanho × log2(quantidade de caracteres possíveis). */
export function entropyBits(options: Options): number {
  const size = poolSize(options);
  return size > 1 ? Math.round(options.length * Math.log2(size)) : 0;
}

export interface Strength {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
}

export function strengthOf(bits: number): Strength {
  if (bits < 28) return { score: 0, label: 'Muito fraca' };
  if (bits < 36) return { score: 1, label: 'Fraca' };
  if (bits < 60) return { score: 2, label: 'Razoável' };
  if (bits < 100) return { score: 3, label: 'Forte' };
  return { score: 4, label: 'Muito forte' };
}

export function charsetLabel(key: CharsetKey): string {
  return {
    upper: 'Letras maiúsculas (A-Z)',
    lower: 'Letras minúsculas (a-z)',
    numbers: 'Números (0-9)',
    symbols: 'Símbolos (!@#$%...)',
  }[key];
}

export async function copyToClipboard(text: string, clipboard: Pick<Clipboard, 'writeText'> | undefined = globalThis.navigator?.clipboard): Promise<boolean> {
  if (!clipboard) return false;
  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
