# NelcotaSkills

Site que mostra as skills deste repositório, que funcionam no Claude, no Codex, no Gemini e em outros agentes que leem `SKILL.md`. Cada skill tem página própria, download em `.zip` e, quando existe, uma demonstração de **antes e depois** do mesmo prompt rodado sem e com a skill.

O site é estático: todas as páginas são geradas no build e servidas por nginx.

## Rodar localmente

Precisa de [Bun](https://bun.sh) na versão de `engines.bun` do `package.json` e do Node Current (o Oxlint e o Oxfmt leem os configs `.ts` com ele).

```sh
bun install
bun run dev       # http://localhost:3000
bun run build     # gera dist/client
bun run preview   # serve o build como o nginx faria, em http://localhost:4173
bun run check     # lint, formatação, tipos, testes e estrutura
```

Enquanto `skills/` estiver vazia, dá para ver o site com as skills de teste:

```sh
SKILLS_DIR=src/core/__fixtures__/valid bun run dev
```

## Adicionar uma skill

1. Crie `skills/<nome>/SKILL.md`. O nome da pasta usa letras minúsculas, números e hífens e vira a URL `/skills/<nome>`.
2. Comece o arquivo com o frontmatter:

   ```md
   ---
   name: <nome>
   description: O que a skill faz e quando o agente deve usá-la.
   ---
   ```

3. Coloque ao lado os arquivos que a skill usa. Tudo entra no `.zip`, menos `showcase/`.
4. Rode `bun run validate:skills`. Se faltar algo, a mensagem diz o arquivo e o campo.

Nenhum código precisa mudar.

## Adicionar um antes e depois

Cada exemplo é uma pasta dentro de `skills/<nome>/showcase/`:

```
skills/<nome>/showcase/<exemplo>/
  showcase.md       ← frontmatter com title e prompt
  antes.md | antes.png | antes.jpg | antes.webp
  depois.md | depois.png | depois.jpg | depois.webp
```

```md
---
title: E-mail de cobrança
prompt: Escreva um e-mail cobrando a fatura de março.
---
```

- Duas imagens viram um slider de comparação; texto vira dois painéis, com o resultado da skill sendo digitado.
- Os resultados precisam ser **reais**: o mesmo prompt rodado sem e com a skill.

## Deploy (Dokploy)

A imagem está em `infra/Dockerfile`: o Bun gera o build e o nginx serve `dist/client` na porta 80.

No Dokploy, crie uma aplicação apontando para este repositório com:

- **Build Type:** Dockerfile
- **Docker File:** `infra/Dockerfile`
- **Docker Context Path:** `.`
- **Porta:** `80`

Para testar a imagem localmente:

```sh
docker build -f infra/Dockerfile -t nelcota-skills .
docker run --rm -p 8080:80 nelcota-skills
```
