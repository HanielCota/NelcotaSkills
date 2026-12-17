import { expect, test } from 'bun:test'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { readSkills } from './read-skills'

const fixtures = fileURLToPath(new URL('../__fixtures__', import.meta.url))

test('reads every valid skill sorted by name, with files and showcases', async () => {
  const result = await readSkills(join(fixtures, 'valid'))

  if (!result.ok) throw new Error(JSON.stringify(result.issues))

  const [writer, plain] = result.value

  expect(result.value.map((skill) => skill.name)).toEqual(['email-writer', 'plain-skill'])
  expect(writer?.description).toBe('Escreve e-mails curtos e diretos.')
  expect(writer?.body.startsWith('# Email writer')).toBe(true)
  expect(writer?.files.map((file) => file.path)).toEqual([
    'scripts/run.ts.txt',
    'SKILL.md',
    'template.md',
  ])
  expect(plain?.showcases).toEqual([])
  expect(plain?.page).toBeNull()
})

test('showcase/pagina.md gives the page its own headline and summary', async () => {
  const result = await readSkills(join(fixtures, 'valid'))

  if (!result.ok) throw new Error(JSON.stringify(result.issues))

  expect(result.value[0]?.page).toEqual({
    headline: 'Peça um e-mail. Ele já sai curto.',
    summary: 'Uma skill que ensina o agente a escrever e-mails curtos e diretos.',
  })
})

test('a showcase pairs the prompt with Markdown or image sides', async () => {
  const result = await readSkills(join(fixtures, 'valid'))

  if (!result.ok) throw new Error(JSON.stringify(result.issues))

  expect(result.value[0]?.showcases).toMatchObject([
    {
      slug: 'cobranca',
      title: 'E-mail de cobrança',
      prompt: 'Escreva um e-mail cobrando a fatura de março.',
      after: {
        kind: 'markdown',
        file: 'depois.md',
        text: 'Oi, Ana. A fatura de março venceu ontem. Consegue pagar até sexta?',
      },
    },
    {
      slug: 'print',
      before: {
        kind: 'image',
        file: 'antes.png',
        extension: 'png',
        size: { width: 512, height: 512 },
      },
      after: {
        kind: 'image',
        file: 'depois.PNG',
        extension: 'png',
        size: { width: 512, height: 512 },
      },
    },
  ])
})

test('reports every broken skill with its path and a clear message', async () => {
  const result = await readSkills(join(fixtures, 'invalid'))

  expect(result).toEqual({
    ok: false,
    issues: [
      {
        path: 'invalid/broken-showcase/showcase/sem-prompt/showcase.md',
        message: 'prompt is required',
      },
      {
        path: 'invalid/broken-showcase/showcase/sem-prompt/depois.gif',
        message: 'unsupported file type',
      },
      {
        path: 'invalid/broken-showcase/showcase/vazio/antes',
        message: 'needs exactly one antes.md, .png, .jpg, .webp or .webm',
      },
      {
        path: 'invalid/broken-showcase/showcase/vazio/depois',
        message: 'needs exactly one depois.md, .png, .jpg, .webp or .webm',
      },
      {
        path: 'invalid/broken-showcase/showcase/pagina.md',
        message: 'summary is required',
      },
      { path: 'invalid/no-header/SKILL.md', message: 'missing or invalid YAML frontmatter' },
      { path: 'invalid/no-skill-file/SKILL.md', message: 'SKILL.md is missing' },
      {
        path: 'invalid/wrong-name/SKILL.md',
        message: 'name "other-name" must match the folder name "wrong-name"',
      },
    ],
  })
})

test('a missing skills folder means an empty catalog', async () => {
  expect(await readSkills(join(fixtures, 'does-not-exist'))).toEqual({ ok: true, value: [] })
})
