# NelcotaSkills

Site que exibe as skills do Claude deste repositório, com página própria para cada skill, download em `.zip` e demonstração animada de **antes e depois** de usar a skill.

O site é gerado de forma **estática** (prerender de todas as rotas no build) e roda num container Caddy numa VPS via Dokploy.

---

## Stack

- **TanStack Start** (React) com **TanStack Router**, file-based routing e prerender estático
- **React 19.3+** (o `<ViewTransition>` dele não é usado: veja Animações)
- **Vite 8** (Rolldown + Oxc) como build
- **Tailwind CSS** (versão mais recente), com os tokens do design system em `@theme`
- **TypeScript 7** (compilador nativo) em modo estrito, e **somente TypeScript** (veja abaixo)
- **Bun** como runtime e gerenciador de pacotes
- **Toolchain Oxc** para tudo que ela cobre:
  - **Oxlint** para lint, com regras type-aware e plugins de React (`oxlint.config.ts`), e o **better-tailwindcss** pelo `jsPlugins` para as classes do Tailwind: forma canônica do próprio Tailwind, classe desconhecida, em conflito, repetida ou obsoleta, com correção no `lint:fix`
  - **Oxfmt** para formatação, ordenação de imports e de classes Tailwind (`oxfmt.config.ts`)
- **Bun Test** + Testing Library (DOM do happy-dom) para testes
- Tooling de qualidade herdado da NelcotaEnterprise em `tools/`: plugin próprio do Oxlint (`tools/quality`), verificador de estrutura + Knip (`tools/structure`), React Doctor e typecheck com **tsrs** e **tsc** nos três perfis do TypeScript
- **Solar Icons** (`@solar-icons/react`, estilo linear, um import por ícone) só pelo componente `Icon` de `src/shared/ui`
- **Caddy** servindo o build em produção

Use sempre `bun` / `bunx`. Nunca use npm, pnpm ou yarn, nem crie outro lockfile além do `bun.lock`.

Não adicione ESLint, Prettier, Biome, Babel, esbuild, Next.js, Redux, styled-components nem bibliotecas de UI prontas. Plugin no formato do ESLint carregado pelo `jsPlugins` do Oxlint (como o `better-tailwindcss`) é permitido: roda dentro do Oxlint, sem o ESLint. Se algo da stack não cobrir um caso, pergunte antes de trazer outra ferramenta.

---

## Versões: sempre a mais recente

Este projeto usa **a versão mais recente de tudo**, não LTS.

- Ao instalar ou atualizar, use sempre a última versão estável publicada (`bun add <pacote>@latest`). Nunca escolha uma versão mais antiga por "segurança".
- Antes de adicionar uma dependência ou escrever config, **confira a versão atual e a documentação atual** dela. Não confie em memória: APIs e nomes de opções mudam.
- Node: versão **Current** mais recente (não LTS), também na máquina e no CI.
- Imagens Docker: `caddy:alpine` e, no build, `oven/bun` na mesma versão de `engines.bun` do `package.json` (o Renovate sobe as duas juntas).
- Patches de tipos de dependências ficam em `patches/` (necessários com `skipLibCheck: false`). Ao atualizar, confira se ainda se aplicam.
- `bun.lock` versionado, para o build ser reproduzível entre atualizações.
- Para atualizar tudo: `bun update --latest`, depois `bun run check` e `bun run build`.
- Se uma versão nova quebrar algo, corrija o código para a versão nova. Só faça downgrade se for impossível, e explique o motivo.
- Nunca use `@ts-ignore`, flags legadas ou APIs marcadas como deprecated para contornar uma atualização.

---

## Somente TypeScript

- **Nenhum arquivo `.js`, `.jsx`, `.mjs` ou `.cjs`** no repositório. Código é `.ts` ou `.tsx`.
- Configs em TS: `vite.config.ts`, `oxlint.config.ts`, `oxfmt.config.ts`, `knip.config.ts`. O plugin do Oxlint também é TS (`tools/quality/quality-plugin.ts`).
- JSON só onde a ferramenta exige: `package.json`, `tsconfig*.json`, `doctor.config.json`, `renovate.json` e o catálogo de textos `src/shared/i18n/pt-BR.json`.
- `tsconfig` com `allowJs: false`.
- Scripts rodam direto com `bun`, sem etapa de compilação.

---

## Estrutura

Projeto único (sem monorepo). Só existe um app, então `apps/` e `packages/` seriam peso sem benefício.

```
skills/                       ← só conteúdo, nenhum código
  <nome-da-skill>/
    SKILL.md
    showcase/                 ← opcional, nunca entra no .zip
      pagina.md               ← opcional: headline e summary da página
      <exemplo>/
        showcase.md           ← frontmatter: title, prompt
        antes.md | antes.png
        depois.md | depois.png

src/
  core/                       ← domínio puro: ler, validar, empacotar skills
    parse/  validate/  read/  bundle/  render/  result/  skill/
    __fixtures__/             ← skills de teste (nunca em skills/)
    index.ts
  modules/                    ← funcionalidades do site
    catalog/                  ← listagem, cards, busca
    skill/                    ← página da skill
    showcase/                 ← antes/depois, slider, toggle, digitação
    download/                 ← geração e link dos .zip
  shared/
    ui/                       ← componentes base (ícone, cabeçalho, HTML confiável)
    motion/                   ← utilitários de animação + reduced motion
    i18n/                     ← pt-BR.json + t()
  routes/                     ← rotas do TanStack Router, finas
    __root.tsx
    index.tsx
    skills.$name.tsx
  styles/
    tokens.css                ← design system (@theme)
    global.css
  router.tsx

tools/
  skills/                     ← validate-skills.ts e build-bundles.ts (importam de #core)
  quality/                    ← plugin do Oxlint, testes das regras, typecheck
  structure/                  ← onde cada arquivo pode ficar
  testing/                    ← DOM dos testes e servidor estático do preview

public/
infra/
  Dockerfile
  Caddyfile

vite.config.ts                ← prerender
knip.config.ts
oxlint.config.ts
oxfmt.config.ts
tsconfig.json
package.json
bun.lock
```

### Responsabilidades

- `skills/` é só conteúdo. Adicionar uma skill nunca deve exigir mudar código.
- `src/core` **não conhece React, TanStack Router/Start nem UI**. É TypeScript puro, testável isolado, usado pelo site e por `tools/skills/`.
- `src/modules` é organizado **por funcionalidade**, não por tipo de arquivo.
- `src/routes` não tem lógica. A rota declara o `loader`, chama o módulo e renderiza componentes do módulo.

### Dados

- Leitura de arquivos acontece **só no servidor/build**. A server function (`createServerFn` com `.validator(schema)`) fica em `<modulo>.operations.ts` e importa direto `server/<modulo>.server.ts`, que chama o `core`: o compilador do Start troca o `handler` por uma chamada no navegador e tira esse import do bundle do cliente.
- `SKILLS_DIR=src/core/__fixtures__/valid bun run build` gera o site com as skills de teste, útil enquanto `skills/` está vazia.
- Como o site é estático, prefira as **static server functions** do TanStack Start, para que os dados sejam resolvidos no build.
- Rotas carregam dados pelo `loader` e leem com `Route.useLoaderData()`. Nada de `useEffect` para buscar dados.
- Todas as rotas são prerenderizadas, incluindo `/skills/<name>` para cada skill encontrada.

### Direção das dependências

```
routes → modules → core
           ↓
         shared
```

- `core` não importa nada de `modules`, `shared`, `routes`, `react` nem do React, Router ou Start do TanStack (`@tanstack/react-*`, `router-*`, `start-*`). O TanStack Markdown e o Highlight não têm framework e podem ser usados.
- `shared` não importa de `modules`.
- Um módulo só importa outro pelo `index.ts`.
- Código `.server.ts` nunca é importado por componente diretamente, só via server function.
- Código do navegador não importa `node:*`, `bun`, `fflate` nem valores de `#core` (só tipos).
- Markdown vira HTML no build com o **TanStack Markdown** (`src/core/render/markdown.ts`), e os blocos de código ganham cor com o **TanStack Highlight** (`src/core/render/highlight.ts`): classes `th-*`, coloridas com os tokens em `global.css`. O frontmatter usa o `Bun.YAML`, lido do runtime em `src/core/runtime/bun-parsers.ts`: importar de `'bun'` dentro de `src/` traz tipos que brigam com os do Vite.

Essas regras são garantidas no `oxlint.config.ts` com `no-restricted-imports` (só o `.operations.ts` importa um módulo de `server/`) e, no build, pela proteção de imports do Start (`importProtection` no `vite.config.ts`), que falha se um `*.server.*` ou `server/` chegar ao navegador. O `bun run check:structure` confere onde cada arquivo pode ficar.

### Imports

Use **subpath imports** nativos (campo `imports` do `package.json`), nunca caminhos relativos longos (`../../..`):

```json
"imports": {
  "#core": "./src/core/index.ts",
  "#modules/*": "./src/modules/*/index.ts",
  "#shared/*": "./src/shared/*/index.ts"
}
```

```ts
import { readSkills } from '#core'
import { ShowcaseSection } from '#modules/showcase'
import { t } from '#shared/i18n'
```

Import relativo só dentro do próprio módulo.

---

## Nomenclatura

| O quê | Padrão | Exemplo |
|---|---|---|
| Pastas | kebab-case, substantivo no singular | `showcase/`, `skill/` |
| Arquivos `.ts` | kebab-case + sufixo de papel | `showcase.service.ts` |
| Componentes | arquivo kebab-case `.tsx`, componente PascalCase | `compare-slider.tsx` → `CompareSlider` |
| Hooks | arquivo e nome com `use` | `use-reduced-motion.ts` → `useReducedMotion` |
| Rotas | convenção do TanStack Router | `skills.$name.tsx` |
| Testes | ao lado do arquivo, `.test.ts(x)` | `showcase.service.test.ts` |
| Funções | camelCase, verbo primeiro | `findShowcase`, `parseSkill` |
| Tipos | PascalCase, sem prefixo `I` | `Skill`, `Showcase` |
| Props | `<Componente>Props` | `CompareSliderProps` |
| Constantes globais | SCREAMING_SNAKE_CASE | `MAX_EXAMPLES` |
| Booleanos | `is`, `has`, `should` | `hasShowcase` |

Sufixos de papel: `.service.ts` (lógica pura), `.operations.ts` (server functions), `server/*.server.ts` (código privado do build), `.schema.ts` (validação), `.types.ts` (tipos), `.test.ts` (teste).

---

## Módulos

Cada módulo segue a mesma anatomia:

```
modules/<modulo>/
  components/
    <componente>.tsx
    <componente>.test.tsx
  hooks/
  <modulo>.schema.ts
  <modulo>.service.ts
  <modulo>.service.test.ts
  <modulo>.operations.ts     ← createServerFn
  server/
    <modulo>.server.ts      ← lê arquivos, chama o core
  <modulo>.types.ts
  index.ts                  ← API pública do módulo
```

- `index.ts` exporta só o que outros precisam. O resto é interno.
- Lógica em `*.service.ts`, como funções puras. Componentes só apresentam.
- Antes de criar um módulo novo, veja se a funcionalidade cabe num existente.

---

## Estilo de código

### Obrigatório

- **Nunca use `else`.** Use guard clauses e early return.
- **Null checks explícitos** antes de usar qualquer valor opcional.
- **Early return** para todo caso inválido ou vazio, no topo da função ou do componente.
- **Linha em branco** separando guardas, lógica e retorno.
- Funções de serviço **não lançam erro em caso esperado**: retornam `null` ou um `Result`. `throw` só para erro realmente inesperado.
- **Código em inglês** (nomes, comentários, testes, logs). **Texto para o usuário em pt-BR**, sempre do catálogo `src/shared/i18n/pt-BR.json` via `t()`. A regra `quality/no-ui-literals` barra texto solto no JSX.
- `curly` em modo `multi-line`: guarda de uma linha pode ficar sem chaves; o resto, com chaves.
- Limites do lint: 300 linhas por arquivo, 50 por função, complexidade 8, aninhamento 3, 4 parâmetros, JSX com profundidade 5.
- **Named exports** sempre. `default export` só onde a ferramenta exige (configs).
- Funções pequenas, com nomes que dizem o que fazem, sempre como `const fn = () => {}` (regra `func-style`).
- Sem asserção que estreita o tipo (`value as Foo`): estreite com um type guard (`value is Foo`).
- Sem `any`. Use `unknown` e estreite o tipo.
- Sem ternário aninhado.
- `import type` para importar apenas tipos.

### Exemplo

```ts
export const findShowcase = (skill: Skill): Showcase | null => {

  const entry = skill.showcase?.[0]

  if (!entry) return null

  if (!entry.before || !entry.after) return null


  const kind = detectKind(entry.before)

  if (kind === 'unknown') return null


  return {
    prompt: entry.prompt,
    before: entry.before,
    after: entry.after,
    kind,
  }
}
```

### Errado

```ts
// ❌ else, aninhamento, sem null check
export const findShowcase = (skill: Skill) => {
  if (skill.showcase) {
    const entry = skill.showcase[0]
    if (entry.before && entry.after) {
      return { ...entry }
    } else {
      return null
    }
  } else {
    return null
  }
}
```

### React

- Só componentes de função, tipados com `type <Componente>Props`.
- Early return também em componente: sem dado, retorne `null` ou o estado vazio no topo.
- Nada de `useEffect` para derivar estado ou buscar dados. Derive no render; busque no `loader`.
- Lógica de interação reutilizável vira hook em `hooks/`.
- Acessibilidade não é opcional: HTML semântico, `aria-*` onde preciso, tudo operável por teclado.

```tsx
type SkillCardProps = {
  skill: Skill | null
}

export const SkillCard = ({ skill }: SkillCardProps) => {

  if (!skill) return null


  const hasShowcase = skill.showcase.length > 0


  return (
    <article className="rounded-2xl border border-border bg-card p-6">
      <h2 className="text-subtitle text-text">{skill.name}</h2>
      <p className="text-body text-text-muted">{skill.description}</p>

      {hasShowcase && <ShowcaseBadge />}
    </article>
  )
}
```

### TypeScript

`tsconfig.json` com, no mínimo:

- `strict: true`
- `noUncheckedIndexedAccess: true`
- `exactOptionalPropertyTypes: true`
- `noImplicitOverride: true`
- `verbatimModuleSyntax: true`
- `allowJs: false`

### Oxlint

Manter ligadas, no mínimo:

- `no-else-return`, `curly`, `eqeqeq`, `no-nested-ternary`
- `typescript/no-explicit-any`, `typescript/consistent-type-imports`
- plugins `react`, `react-hooks` e `jsx-a11y`
- `no-restricted-imports` garantindo a direção das dependências
- as regras type-aware e `options.typeCheck`, que mostra os erros do TypeScript junto do lint

A categoria `correctness` já liga as regras básicas: liste no config só a regra que está fora dela ou que precisa de opções.

Não desligue regra com comentário sem explicar o motivo na mesma linha.

As regras do plugin `quality` têm testes de unidade com o `RuleTester` do Oxlint (`tools/quality/quality-rules.test.ts`); o `test:rules` confere as mesmas amostras pelo config inteiro.

---

## Design

**Tema escuro apenas.** Os tokens ficam em `src/styles/tokens.css`, no `@theme` do Tailwind. Use somente eles: nada de cor, tamanho ou fonte solta no código.

### Tipografia: Geist

Geist para a interface e Geist Mono para códigos, hex, nomes de arquivo e trechos técnicos.

| Token | Tamanho | Peso | Uso |
|---|---|---|---|
| `title` | 64px | 300 | títulos de página (fluido com `clamp` no mobile) |
| `heading` | 38px | 400 | títulos de seção (fluido no mobile) |
| `headline` | 20px | 400 | títulos de card |
| `subtitle` | 24px | 400 | subtítulos |
| `body` | 15–16px | 300 | texto corrido, line-height 1.5 |
| `label` | 14px | 400 | rótulos, metadados, selos |
| `button` | 13,5px | 500 | botões: 40px de altura, canto de 7px (`rounded-button`), principal com `button-primary` |
| `note` | 13px | 300 | notas; nada no site fica abaixo de 13px |

Larguras: `page` (72rem) é a coluna do site; `wide` (90rem) é a da página da skill, para o antes e depois ter espaço. Navbar e rodapé seguem a largura da página aberta.

### Cores

| Token | Hex | Uso |
|---|---|---|
| `bg` | `#0E0E10` | texto do botão principal e detalhes mais escuros sobre imagens |
| `card` | `#141416` | fundo da página e blocos de código dentro de cards |
| `surface` | `#18181B` | cards, campos, janelas e avisos |
| `panel` | `#131315` | fundo do painel e do menu |
| `border` | `#2A2A2F` | divisões |
| `border-strong` | `#35353B` | campos, botões secundários |
| `line` | branco a 16% | divisórias finas: listas, abas, rótulos de seção, antes e depois, rodapé |
| `edge` | branco a 10% | contorno de cards, janelas e pílulas |
| `tint` | branco a 7% | preenchimento discreto: balão do pedido, selos neutros |
| `scrim` | `bg` a 45% | véu sob texto ou botões em cima de foto |
| `text-soft` | `text` a 85% | texto de apoio em cima de foto |
| `mint-tint` / `mint-edge` | menta a 10% / 40% | preenchimento e contorno do lado "com a skill" e da seleção |
| `text` | `#EDEDF2` | títulos e corpo |
| `text-muted` | `#9C9CA5` | texto de apoio |
| `primary` | `#FFFFFF` | botão principal (texto em `#0E0E10`) |
| `error` | `#FF9BB5` | mensagens de erro |
| `success` | `#3FCF8E` | confirmações |
| `mint` | `#7CF5C8` | destaque principal: foco, links, lado "com a skill" |
| `pink` | `#FFB3D1` | destaque secundário |
| `warning` | `#FFC457` | avisos e atenção |

### Regras de cor

- Nada de opacidade solta (`text-text/80`, `border-primary/12`): use os tokens acima.
- Profundidade só com `shadow-window` (janelas apoiadas na página) e `shadow-float` (barras que flutuam).

- Contraste mínimo AA para todo texto.
- No antes e depois: o lado "sem a skill" usa tons neutros (`text-muted`, `border`); o lado "com a skill" ganha o destaque em `mint`.
- O anel de foco usa `mint` e é sempre visível.
- Molduras estreladas (`art`) e janelas escuras (`glass`) ficam em `global.css` e só misturam tokens, no estilo da referência visual hyzecloud.com. O topo das páginas usa a ilustração `public/hero/hero.webp` pelo componente `HeroBackdrop`, e as seções de baixo da página inicial têm o jardim com o sábio lendo, `public/hero/garden.webp`, espelhado e bem apagado ao fundo (`GardenBackdrop`).

---

## Skills e showcase

- Todo `SKILL.md` precisa de frontmatter com `name` e `description`. O build **falha com mensagem clara** se faltar.
- O `validate:skills` roda também o `intent maintainer validate` do **TanStack Intent**: `SKILL.md` com até 500 linhas, links relativos que existem e arquivos de `references/` linkados direto do `SKILL.md`.
- O `name` da skill define a URL: `/skills/<name>`.
- O `.zip` de download contém a pasta da skill **sem** `showcase/`, com o `SKILL.md` no topo. Gerado por `tools/skills/build-bundles.ts` antes do build, junto com as imagens do showcase em `public/showcase/`.
- O `name` precisa ser igual ao nome da pasta, com letras minúsculas, números e hífens.
- `showcase/pagina.md` (opcional) dá à página da skill um título e uma frase em linguagem simples, no frontmatter: `headline` e `summary`. Sem ele, a página usa um título genérico e a `description`.
- Showcase é opcional. Skill sem showcase funciona normalmente, só sem a seção de antes e depois.
- `antes` e `depois` podem ser markdown, imagem (`.png`, `.jpg`, `.webp`) ou uma gravação curta sem som (`.webm`) do resultado real sendo usado, com os mesmos gestos nos dois lados.
- Markdown é renderizado **no build**, nunca no navegador.
- Os exemplos de antes e depois devem ser **reais**: o mesmo prompt rodado sem e com a skill. Nunca invente um resultado.
- Sem skills, o site mostra um estado vazio bem desenhado.

---

## Animações

- Ordem de preferência: **CSS** (incluindo view transitions) → hook próprio em TypeScript. Biblioteca de animação só se os dois não resolverem, e perguntando antes.
- Transição card → página da skill pela view transition do TanStack Router (`viewTransition` no `Link` do card) e `view-transition-name` igual no título do card e na pílula do cabeçalho. O `<ViewTransition>` do React não dispara aqui: o roteador atualiza o estado fora de uma transição que o React consiga animar.
- Seções não animam ao entrar na tela: o conteúdo aparece pronto. A única entrada é a do topo da página (hero e cabeçalho da skill), com escalonamento de no máximo 30ms por item.
- **Sempre** respeite `prefers-reduced-motion`: mostre o estado final, sem efeito.
- Interações (slider, toggle) funcionam com mouse, toque e teclado.
- Utilitários de animação ficam em `src/shared/motion/`.

---

## Comandos

```sh
bun install                # instala dependências
bun run dev                # servidor de desenvolvimento
bun run build              # bundles + build com prerender
bun run preview            # serve o build localmente

bun run lint               # oxlint (type-aware, erros do TypeScript + plugin quality)
bun run lint:fix           # oxlint com auto-fix
bun run fmt                # oxfmt + lint:fix (corrige também as classes do Tailwind) + oxfmt
bun run fmt:check          # oxfmt --check
bun run typecheck          # tsrs e tsc nos três perfis
bun run test               # bun test
bun run test:rules         # confere que cada regra do lint dispara
bun run check:structure    # localização dos arquivos + Knip
bun run check:react        # React Doctor
bun run validate:skills    # valida a pasta skills/ (nosso validador + TanStack Intent)

bun run check              # tudo acima, na ordem do CI
```

`bun run preview` serve `dist/client` como o Caddy faria (arquivos, índices de pasta e 404).

Os configs `oxlint.config.ts` e `oxfmt.config.ts` precisam de um Node que execute TypeScript instalado na máquina e no CI (use o Node Current mais recente).

Antes de dar uma tarefa como concluída, rode `bun run check` e `bun run build`. Os dois precisam passar.

---

## Deploy

- Imagem definida em `infra/Dockerfile`, multi-stage: build com `oven/bun` na versão de `engines.bun` (`bun ci` + `bun run build`), depois `caddy:alpine` servindo a saída estática do prerender na porta 80.
- O contexto do build é a raiz do repositório (`.`).
- No Dokploy: Build Type `Dockerfile`, Docker File `infra/Dockerfile`, contexto `.`, porta `80`.
- `infra/Caddyfile` com cache longo para assets com hash, sem cache para HTML e página 404 personalizada.
- Se um dia o site precisar de algo dinâmico (login, contador), troque a etapa final para rodar o servidor do TanStack Start com Bun. O resto do setup continua igual.

---

## Ao trabalhar neste repositório

- Siga o estilo acima mesmo em arquivos pequenos e scripts.
- Código novo de lógica vem com teste; componente com interação vem com teste de interação.
- Não mude a estrutura de pastas nem adicione dependências sem necessidade clara; se precisar, explique o motivo.
- Mensagens de commit, nomes de branch e textos de PR em **inglês**, curtos, no imperativo (`Add comparison slider`).
