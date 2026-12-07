import {
  AMBIGUOUS,
  CHARSETS,
  DEFAULT_OPTIONS,
  copyToClipboard,
  entropyBits,
  generatePassword,
  poolSize,
  secureRandomInt,
  selectedCharsets,
  strengthOf,
  validateOptions,
  type Options,
} from './password';

const only = (overrides: Partial<Options>): Options => ({
  ...DEFAULT_OPTIONS,
  upper: false,
  lower: false,
  numbers: false,
  symbols: false,
  ...overrides,
});

describe('secureRandomInt', () => {
  it('usa crypto.getRandomValues e devolve valores dentro da faixa', () => {
    const spy = vi.spyOn(globalThis.crypto, 'getRandomValues');
    for (let i = 0; i < 200; i++) {
      const value = secureRandomInt(7);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(7);
    }
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('descarta valores do fim da faixa para evitar viés', () => {
    const values = [0xffffffff, 10];
    const source = {
      getRandomValues: (array: Uint32Array) => {
        array[0] = values.shift()!;
        return array;
      },
    } as unknown as Pick<Crypto, 'getRandomValues'>;
    // 2^32 não é múltiplo de 3, então 0xffffffff cai fora do limite e é sorteado de novo
    expect(secureRandomInt(3, source)).toBe(10 % 3);
    expect(values).toHaveLength(0);
  });

  it('recusa faixa inválida', () => {
    expect(() => secureRandomInt(0)).toThrow(RangeError);
    expect(() => secureRandomInt(2.5)).toThrow(RangeError);
  });
});

describe('validação', () => {
  it('exige pelo menos um tipo de caractere', () => {
    expect(validateOptions(only({}))).toBe('Escolha pelo menos um tipo de caractere.');
    expect(validateOptions(only({ numbers: true }))).toBeNull();
  });

  it('exige tamanho entre 4 e 64', () => {
    expect(validateOptions({ ...DEFAULT_OPTIONS, length: 3 })).toContain('entre 4 e 64');
    expect(validateOptions({ ...DEFAULT_OPTIONS, length: 65 })).toContain('entre 4 e 64');
    expect(validateOptions({ ...DEFAULT_OPTIONS, length: 4 })).toBeNull();
  });
});

describe('generatePassword', () => {
  it('respeita o tamanho e usa só os caracteres permitidos', () => {
    const password = generatePassword(only({ length: 32, numbers: true }));
    expect(password).toMatch(/^\d{32}$/);
  });

  it('sempre inclui pelo menos um caractere de cada tipo marcado', () => {
    for (let i = 0; i < 50; i++) {
      const password = generatePassword({ ...DEFAULT_OPTIONS, length: 4 });
      expect(password).toMatch(/[A-Z]/);
      expect(password).toMatch(/[a-z]/);
      expect(password).toMatch(/\d/);
      expect([...password].some((c) => CHARSETS.symbols.includes(c))).toBe(true);
    }
  });

  it('não usa caracteres ambíguos quando a opção está marcada', () => {
    const password = generatePassword({ ...DEFAULT_OPTIONS, length: 64, excludeAmbiguous: true });
    expect([...password].some((c) => AMBIGUOUS.includes(c))).toBe(false);
  });

  it('é determinística com um sorteio falso (útil para testar)', () => {
    const alwaysZero = () => 0;
    expect(generatePassword(only({ length: 5, upper: true, numbers: true }), alwaysZero)).toBe('0AAAA');
  });

  it('gera senhas diferentes a cada chamada', () => {
    const passwords = new Set(Array.from({ length: 20 }, () => generatePassword(DEFAULT_OPTIONS)));
    expect(passwords.size).toBe(20);
  });

  it('lança erro com opções inválidas', () => {
    expect(() => generatePassword(only({}))).toThrow('Escolha pelo menos um tipo de caractere.');
  });
});

describe('força da senha', () => {
  it('soma os conjuntos marcados, sem os ambíguos quando pedido', () => {
    expect(poolSize(DEFAULT_OPTIONS)).toBe(26 + 26 + 10 + CHARSETS.symbols.length);
    expect(selectedCharsets(only({ numbers: true, excludeAmbiguous: true }))).toEqual(['23456789']);
  });

  it('calcula a entropia pelo tamanho e pelo conjunto', () => {
    expect(entropyBits(only({ length: 10, numbers: true }))).toBe(33);
    expect(entropyBits(only({}))).toBe(0);
  });

  it('classifica em cinco níveis', () => {
    expect(strengthOf(20)).toEqual({ score: 0, label: 'Muito fraca' });
    expect(strengthOf(33).label).toBe('Fraca');
    expect(strengthOf(50).label).toBe('Razoável');
    expect(strengthOf(80).label).toBe('Forte');
    expect(strengthOf(105)).toEqual({ score: 4, label: 'Muito forte' });
  });

  it('a senha padrão de 16 caracteres com tudo marcado é muito forte', () => {
    expect(entropyBits(DEFAULT_OPTIONS)).toBe(103);
    expect(strengthOf(entropyBits(DEFAULT_OPTIONS)).label).toBe('Muito forte');
  });
});

describe('copyToClipboard', () => {
  it('copia e avisa que deu certo', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    await expect(copyToClipboard('abc', { writeText })).resolves.toBe(true);
    expect(writeText).toHaveBeenCalledWith('abc');
  });

  it('avisa quando o navegador bloqueia ou não tem clipboard', async () => {
    await expect(copyToClipboard('abc', { writeText: vi.fn().mockRejectedValue(new Error('negado')) })).resolves.toBe(false);
    await expect(copyToClipboard('abc', undefined)).resolves.toBe(false);
  });
});
