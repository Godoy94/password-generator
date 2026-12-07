import { ComponentFixture, TestBed } from '@angular/core/testing';
import { App } from './app';
import { AMBIGUOUS } from './password/password';

describe('App', () => {
  let fixture: ComponentFixture<App>;
  let element: HTMLElement;
  const writeText = vi.fn();

  const password = () => element.querySelector('[data-testid=password]')?.textContent?.trim() ?? '';
  const strengthLabel = () => element.querySelector('[data-testid=strength-label]')?.textContent?.trim();
  const text = () => element.textContent ?? '';
  function button(label: string): HTMLButtonElement {
    const found = Array.from(element.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.trim() === label);
    if (!found) throw new Error(`Botão "${label}" não encontrado`);
    return found;
  }
  function toggle(label: string): HTMLInputElement {
    const found = Array.from(element.querySelectorAll('label')).find((l) => l.textContent?.includes(label));
    return found!.querySelector('input')!;
  }
  async function click(target: HTMLElement) {
    target.click();
    await fixture.whenStable();
  }
  async function setLength(value: number) {
    const range = element.querySelector<HTMLInputElement>('#tamanho')!;
    range.value = String(value);
    range.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    writeText.mockReset().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await TestBed.configureTestingModule({ imports: [App] }).compileComponents();
    fixture = TestBed.createComponent(App);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('já abre com uma senha de 16 caracteres muito forte', () => {
    expect(password()).toHaveLength(16);
    expect(strengthLabel()).toBe('Muito forte');
    expect(element.querySelector('[role=meter]')?.getAttribute('aria-valuenow')).toBe('4');
  });

  it('usa crypto.getRandomValues para gerar', async () => {
    const spy = vi.spyOn(globalThis.crypto, 'getRandomValues');
    await click(button('Gerar outra'));
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('muda o tamanho pelo slider', async () => {
    await setLength(40);
    expect(password()).toHaveLength(40);
    expect(element.querySelector('#tamanho')?.getAttribute('aria-valuetext')).toBe('40 caracteres');
  });

  it('gera só com os tipos marcados', async () => {
    await click(toggle('Letras maiúsculas'));
    await click(toggle('Letras minúsculas'));
    await click(toggle('Símbolos'));
    expect(password()).toMatch(/^\d{16}$/);
    expect(strengthLabel()).toBe('Razoável');
  });

  it('avisa e bloqueia quando nenhum tipo está marcado', async () => {
    for (const label of ['Letras maiúsculas', 'Letras minúsculas', 'Números', 'Símbolos']) {
      await click(toggle(label));
    }
    expect(element.querySelector('[role=alert]')?.textContent).toContain('Escolha pelo menos um tipo de caractere.');
    expect(password()).toBe('Escolha as opções abaixo');
    expect(button('Copiar').disabled).toBe(true);
    expect(button('Gerar outra').disabled).toBe(true);
    expect(strengthLabel()).toBe('—');

    await click(toggle('Números'));
    expect(element.querySelector('[role=alert]')).toBeNull();
    expect(password()).toMatch(/^\d{16}$/);
  });

  it('tira os caracteres parecidos quando pedido', async () => {
    await setLength(64);
    await click(toggle('Evitar caracteres parecidos'));
    expect([...password()].some((c) => AMBIGUOUS.includes(c))).toBe(false);
  });

  it('gera uma senha nova a cada clique', async () => {
    const first = password();
    await click(button('Gerar outra'));
    expect(password()).not.toBe(first);
  });

  it('copia a senha e mostra a confirmação', async () => {
    await click(button('Copiar'));
    await fixture.whenStable();
    expect(writeText).toHaveBeenCalledWith(password());
    expect(text()).toContain('Senha copiada para a área de transferência.');
    expect(button('Copiada! ✓')).toBeTruthy();
  });

  it('explica quando não consegue copiar', async () => {
    writeText.mockRejectedValueOnce(new Error('negado'));
    await click(button('Copiar'));
    await fixture.whenStable();
    expect(element.querySelector('[role=alert]')?.textContent).toContain('Não foi possível copiar');
  });
});
