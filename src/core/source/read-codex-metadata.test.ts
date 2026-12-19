import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { readCodexMetadata } from './read-codex-metadata'

const withSkill = async (yaml: string | null, check: (directory: string) => Promise<void>) => {
  const directory = await mkdtemp(join(tmpdir(), 'nelcota-codex-'))

  try {
    if (yaml !== null) {
      await mkdir(join(directory, 'agents'))
      await writeFile(join(directory, 'agents', 'openai.yaml'), yaml)
    }

    await check(directory)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

const read = (directory: string) =>
  readCodexMetadata({ directory, label: 'skills/writer' }, 'writer')

const PATH = 'skills/writer/agents/openai.yaml'

test('a skill without agents/openai.yaml is valid', async () => {
  await withSkill(null, async (directory) => {
    expect(await read(directory)).toEqual({ ok: true, value: null })
  })
})

test('accepts the interface and policy Codex reads', async () => {
  const yaml = [
    'interface:',
    '  display_name: "Writer"',
    '  short_description: "Short, direct e-mails"',
    '  brand_color: "#7CF5C8"',
    '  default_prompt: "Use $writer to answer this e-mail."',
    'policy:',
    '  allow_implicit_invocation: true',
  ].join('\n')

  await withSkill(yaml, async (directory) => {
    expect(await read(directory)).toEqual({ ok: true, value: null })
  })
})

test('reports every field Codex would show wrong', async () => {
  const yaml = [
    'interface:',
    '  display_name: ""',
    `  short_description: "${'x'.repeat(65)}"`,
    '  brand_color: "mint"',
    '  default_prompt: "Use the writer skill."',
    'policy:',
    '  allow_implicit_invocation: "yes"',
  ].join('\n')

  await withSkill(yaml, async (directory) => {
    expect(await read(directory)).toEqual({
      ok: false,
      issues: [
        { path: PATH, message: 'interface.display_name is required' },
        {
          path: PATH,
          message: 'interface.short_description must have at most 64 characters',
        },
        { path: PATH, message: 'interface.brand_color must be a #RRGGBB color' },
        { path: PATH, message: 'interface.default_prompt must use $writer' },
        { path: PATH, message: 'policy.allow_implicit_invocation must be true or false' },
      ],
    })
  })
})

test('a file that is not YAML, or has no interface, is rejected', async () => {
  await withSkill('interface: [', async (directory) => {
    expect(await read(directory)).toEqual({
      ok: false,
      issues: [{ path: PATH, message: 'invalid YAML' }],
    })
  })

  await withSkill('policy:\n  allow_implicit_invocation: false\n', async (directory) => {
    expect(await read(directory)).toEqual({
      ok: false,
      issues: [{ path: PATH, message: 'interface is required' }],
    })
  })
})
