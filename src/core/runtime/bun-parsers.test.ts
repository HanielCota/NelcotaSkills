import { expect, test } from 'bun:test'

import { bunParsers } from './bun-parsers'

test('reads the YAML parser built into Bun', () => {
  const { YAML } = bunParsers()

  expect(YAML.parse('name: email-writer')).toEqual({ name: 'email-writer' })
})
