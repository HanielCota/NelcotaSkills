<div align="center">

<img src="public/og.jpg" alt="NelcotaSkills" width="100%" />

# NelcotaSkills

**Skills para assistentes de IA, com prova de que funcionam.**

Cada skill tem página própria, download em `.zip` e um **antes e depois** real:
o mesmo pedido feito ao assistente sem e com a skill.

[**skills.nelcota.com**](https://skills.nelcota.com) · [Skills](#-skills) · [Começar](#-começar) · [Adicionar uma skill](#-adicionar-uma-skill) · [Deploy](#-deploy)

<br />

![Bun](https://img.shields.io/badge/Bun-1.4-14151a?style=flat-square&logo=bun&logoColor=white)
![TanStack Start](https://img.shields.io/badge/TanStack_Start-static-14151a?style=flat-square&logo=reactquery&logoColor=FF4154)
![React](https://img.shields.io/badge/React-19.3-14151a?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-8-14151a?style=flat-square&logo=vite&logoColor=646CFF)
![TypeScript](https://img.shields.io/badge/TypeScript-7-14151a?style=flat-square&logo=typescript&logoColor=3178C6)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-14151a?style=flat-square&logo=tailwindcss&logoColor=06B6D4)
![Oxc](https://img.shields.io/badge/Oxlint_+_Oxfmt-14151a?style=flat-square&logoColor=white)

</div>

---

## ✦ O que é

Um catálogo estático das skills deste repositório. Elas seguem o formato `SKILL.md` e funcionam no **Claude**, no **Codex**, no **Gemini**, no **Cursor**, no **GitHub Copilot** e em qualquer agente que leia esse formato.

- **Uma página por skill**, gerada a partir da própria pasta em `skills/`
- **Download em `.zip`** pronto para instalar, sem a pasta de demonstração
- **Antes e depois** com slider de comparação, vídeos lado a lado ou texto sendo digitado
- **Zero código para publicar**: criou a pasta, o build faz o resto
- **Estático de ponta a ponta**: todas as rotas são prerenderizadas e servidas pelo Caddy

## ✦ Skills

| Skill                                                                    | O que faz                                                                                                                                                    |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [**nelcota-sidebar**](https://skills.nelcota.com/skills/nelcota-sidebar) | Monta a barra lateral de um app com ícones, nomes e contadores alinhados em eixos comuns, aberta, recolhida, em trilho com painel ou como gaveta no celular. |
| [**nelcota-inkline**](https://skills.nelcota.com/skills/nelcota-inkline) | Mede no navegador onde ícones e texto realmente ficam, acha o que escapou da linha por poucos pixels e corrige a regra de CSS que causou o desvio.           |

<details>
<summary><b>Ver um antes e depois</b> (nelcota-sidebar)</summary>
<br />

> Cria a sidebar de um app de gestão de tarefas, com workspace, itens com contadores, uma seção de projetos que recolhe e um botão para deixar só os ícones.

|                                               Sem a skill                                               |                                               Com a skill                                                |
| :-----------------------------------------------------------------------------------------------------: | :------------------------------------------------------------------------------------------------------: |
| <img src="skills/nelcota-sidebar/showcase/sidebar-aberta/antes.png" alt="Sidebar gerada sem a skill" /> | <img src="skills/nelcota-sidebar/showcase/sidebar-aberta/depois.png" alt="Sidebar gerada com a skill" /> |

</details>

## ✦ Começar

**Requisitos:** [Bun](https://bun.sh) na versão de `engines.bun` do `package.json` e o **Node Current** (o Oxlint e o Oxfmt leem os configs `.ts` com ele).

```sh
bun install
bun run dev        # http://localhost:3000
```

Sem nenhuma skill em `skills/`, dá para ver o site com as skills de teste:

```sh
SKILLS_DIR=src/core/__fixtures__/valid bun run dev
```

### Comandos

| Comando                   | O que faz                                                    |
| ------------------------- | ------------------------------------------------------------ |
| `bun run dev`             | Gera os `.zip` e sobe o servidor de desenvolvimento          |
| `bun run build`           | Gera os `.zip` e o site estático em `dist/client`            |
| `bun run preview`         | Serve o build como o Caddy faria, em `http://localhost:4173` |
| `bun run check`           | Tudo o que o CI roda, na mesma ordem                         |
| `bun run fmt`             | Formata, corrige o lint e ordena as classes do Tailwind      |
| `bun run validate:skills` | Valida a pasta `skills/`                                     |

<details>
<summary>O que o <code>bun run check</code> cobre</summary>
<br />

| Etapa                                          | Ferramenta                  |
| ---------------------------------------------- | --------------------------- |
| Estrutura de pastas e código morto             | `check:structure` + Knip    |
| Formatação                                     | Oxfmt                       |
| Lint type-aware, React, a11y e regras próprias | Oxlint + `tools/quality`    |
| Saúde dos componentes                          | React Doctor                |
| Classes do Tailwind                            | Oxlint + better-tailwindcss |
| Tipos nos três perfis                          | tsrs + tsc                  |
| Testes e testes das regras do lint             | Bun Test + Testing Library  |
| Conteúdo das skills                            | `validate:skills` + Intent  |

</details>

## ✦ Adicionar uma skill

Nenhum código muda. Só conteúdo.

```
skills/<nome>/
├─ SKILL.md            ← obrigatório
├─ references/ …       ← o que a skill usar (entra no .zip)
└─ showcase/           ← opcional, nunca entra no .zip
   ├─ pagina.md        ← headline e summary da página
   └─ <exemplo>/
      ├─ showcase.md   ← title e prompt
      ├─ antes.(md|png|jpg|webp|webm)
      └─ depois.(md|png|jpg|webp|webm)
```

**1. Crie o `SKILL.md`** com o frontmatter. O `name` é igual ao nome da pasta (minúsculas, números e hífens) e vira a URL `/skills/<nome>`.

```md
---
name: nelcota-exemplo
description: O que a skill faz e quando o agente deve usá-la.
---
```

**2. (Opcional) Dê à página um título em linguagem simples** com `showcase/pagina.md`:

```md
---
headline: Peça uma barra lateral. Ela já sai alinhada.
summary: Esta skill ensina o seu assistente de IA a montar a barra lateral de um app.
---
```

**3. (Opcional) Adicione exemplos de antes e depois**, cada um numa pasta com `showcase.md`:

```md
---
title: Sidebar aberta
prompt: Cria a sidebar de um app de gestão de tarefas…
---
```

| Arquivos     | Como aparece                                          |
| ------------ | ----------------------------------------------------- |
| Duas imagens | Slider de comparação                                  |
| Dois `.webm` | Vídeos lado a lado, sem som                           |
| Dois `.md`   | Dois painéis, com o resultado da skill sendo digitado |

**4. Valide:**

```sh
bun run validate:skills
```

Se faltar algo, a mensagem diz o arquivo e o campo.

> [!IMPORTANT]
> Os exemplos precisam ser **reais**: o mesmo prompt rodado sem e com a skill. Nunca um resultado inventado.

## ✦ Como funciona

```mermaid
flowchart LR
    A["skills/"] --> B["src/core<br/>lê, valida e empacota"]
    B --> C["tools/skills<br/>.zip e imagens"]
    B --> D["server functions<br/>estáticas"]
    D --> E["prerender<br/>de todas as rotas"]
    C --> F["dist/client"]
    E --> F
    F --> G["Caddy"]
```

- **`src/core`** é TypeScript puro: não conhece React nem o roteador, e é usado tanto pelo site quanto pelos scripts de build.
- **`src/modules`** é organizado por funcionalidade: `catalog`, `skill`, `showcase` e `download`.
- **`src/routes`** só declara o `loader` e renderiza. Os dados são resolvidos no build, e o markdown é renderizado no build, nunca no navegador.

```
routes → modules → core
           ↓
         shared
```

A direção das dependências é garantida pelo Oxlint e pelo `check:structure`. As regras completas de código, nomenclatura e design estão no [`CLAUDE.md`](CLAUDE.md).

## ✦ Design

Tema escuro, tipografia **Geist** e **Geist Mono**, e todos os valores vindos de tokens em [`src/styles/tokens.css`](src/styles/tokens.css). O lado "sem a skill" usa tons neutros; o lado "com a skill" ganha o destaque em menta.

Todas as animações respeitam `prefers-reduced-motion`, e o slider, as abas e o menu funcionam com mouse, toque e teclado.

## ✦ Deploy

A imagem em [`infra/Dockerfile`](infra/Dockerfile) é multi-stage: o `oven/bun` gera o build e o `caddy:alpine` serve `dist/client` na porta 80, com cache longo para assets com hash e sem cache para HTML.

**No Dokploy**

| Campo               | Valor              |
| ------------------- | ------------------ |
| Build Type          | `Dockerfile`       |
| Docker File         | `infra/Dockerfile` |
| Docker Context Path | `.`                |
| Porta               | `80`               |

**Localmente**

```sh
docker build -f infra/Dockerfile -t nelcota-skills .
docker run --rm -p 8080:80 nelcota-skills
```

## ✦ Atualizações

O projeto usa sempre a versão mais recente de tudo, não LTS. O Renovate abre as atualizações; para atualizar à mão:

```sh
bun update --latest
bun run check
bun run build
```

<br />

<div align="center">
<sub>Feito por <a href="https://skills.nelcota.com">Nelcota</a></sub>
</div>
