# Gerador de Senhas 🔐

[![CI](https://github.com/Godoy94/password-generator/actions/workflows/ci.yml/badge.svg)](https://github.com/Godoy94/password-generator/actions/workflows/ci.yml)

Gerador de senhas que roda todo no navegador, feito **duas vezes**: uma em **Angular** e outra em **React**, com as mesmas funcionalidades e o mesmo visual. Parece simples, mas tem uns detalhes interessantes de aleatoriedade e de acessibilidade que eu quis resolver direito.

## O que o app faz

- Escolhe o tamanho da senha com um slider (de 4 a 64 caracteres).
- Liga e desliga letras maiúsculas, minúsculas, números e símbolos.
- Opção para evitar caracteres que se confundem na leitura (`I`, `l`, `1`, `O`, `0`, `o`).
- Garante pelo menos um caractere de cada tipo marcado e embaralha o resultado.
- Medidor de força em cinco níveis, calculado pela entropia (tamanho × log2 do número de caracteres possíveis).
- Copiar com um clique, com aviso de sucesso ou de erro (quando o navegador bloqueia a área de transferência).
- Se nenhum tipo de caractere estiver marcado, mostra o aviso e desabilita os botões.
- Toda mudança nas opções já gera uma senha nova.
- Acessível: `role="switch"` nas opções, `role="meter"` na força, slider com `aria-valuetext` e foco visível em tudo.

## Sobre a aleatoriedade

A senha usa `crypto.getRandomValues`, o gerador seguro do navegador, e **não** `Math.random`. Para escolher um caractere entre N possíveis, descarto os números do fim da faixa antes de fazer o módulo (rejection sampling). Sem isso, alguns caracteres sairiam um pouco mais que outros.

A função de geração recebe o sorteio por parâmetro, então nos testes dá para passar um sorteio falso e conferir o resultado exato.

## Tecnologias

| Pasta | Stack |
| --- | --- |
| [`angular/`](angular) | Angular 22 (standalone components, signals, `computed`, novo control flow), Tailwind CSS 4, testes com Vitest |
| [`react/`](react) | React 19, Vite, TypeScript, Tailwind CSS 4, testes com Vitest e React Testing Library, lint com oxlint |

Nenhuma biblioteca extra além do framework e do Tailwind.

## Como rodar

Precisa do [Node.js](https://nodejs.org/) 22 ou 24 (o CI usa o 24).

### Angular

```bash
cd angular
npm install
npm start        # http://localhost:4200
npm test         # roda os testes uma vez
npm run build    # gera dist/angular/browser
```

### React

```bash
cd react
npm install
npm run dev      # http://localhost:5173
npm test
npm run lint
npm run build    # gera dist/
```

## Estrutura

```
password-generator/
├── angular/src/app/
│   ├── app.ts / app.html        # tela e opções
│   ├── components/strength-meter.ts
│   └── password/password.ts     # geração, validação, entropia e cópia
├── react/src/
│   ├── App.tsx
│   ├── components/StrengthMeter.tsx
│   └── lib/password.ts          # mesmo código do Angular
└── .github/workflows/ci.yml
```

## Testes

- **Regras** (`password.ts`, igual nas duas versões): uso do `crypto.getRandomValues`, descarte para evitar viés, tamanho e conjuntos respeitados, um caractere de cada tipo garantido, sem ambíguos, resultado exato com sorteio falso, validação, entropia, níveis de força e cópia com e sem permissão.
- **Telas** (mesmos cenários nas duas versões): senha inicial, slider, opções, aviso sem nenhum tipo marcado, caracteres parecidos, gerar outra, copiar e erro ao copiar.

## Licença

[MIT](LICENSE) © Gustavo Godoy Domingues
