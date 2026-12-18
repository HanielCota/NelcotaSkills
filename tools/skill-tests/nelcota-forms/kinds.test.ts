import { expect, test } from 'bun:test'

import {
  digitsOf,
  familyOf,
  fieldToken,
  kindFromSources,
  kindOf,
  normalizeLabel,
  resolvePerson,
} from '#skills/nelcota-forms/scripts/probe/kinds.ts'

test('labels read the way people write them, in Portuguese and English', () => {
  expect(kindOf('Nome completo')).toBe('full-name')
  expect(kindOf('Sobrenome *')).toBe('family-name')
  expect(kindOf('E-mail')).toBe('email')
  expect(kindOf('Endereço de e-mail')).toBe('email')
  expect(kindOf('Celular (WhatsApp)')).toBe('tel')
  expect(kindOf('CEP')).toBe('postal-code')
  expect(kindOf('Endereço')).toBe('street')
  expect(kindOf('Número')).toBe('house-number')
  expect(kindOf('Nº')).toBe('house-number')
  expect(kindOf('Complemento (opcional)')).toBe('line2')
  expect(kindOf('Bairro')).toBe('neighborhood')
  expect(kindOf('Cidade')).toBe('city')
  expect(kindOf('UF')).toBe('state')
  expect(kindOf('CPF')).toBe('cpf')
  expect(kindOf('Data de nascimento')).toBe('bday')
  expect(kindOf('ZIP code')).toBe('postal-code')
})

test('a card number is a card before it is a house number, and a username is not a name', () => {
  expect(kindOf('Número do cartão')).toBe('cc-number')
  expect(kindOf('Nome impresso no cartão')).toBe('cc-name')
  expect(kindOf('Nome de usuário')).toBe('username')
  expect(kindOf('Nome da empresa')).toBe('organization')
  expect(kindOf('Crie uma senha')).toBe('new-password')
  expect(kindOf('Senha')).toBe('current-password')
})

test('labels that ask for nothing a profile holds have no kind', () => {
  expect(kindOf('Estado civil')).toBeNull()
  expect(kindOf('Como nos conheceu?')).toBeNull()
  expect(kindOf('')).toBeNull()
})

test('names and ids written by developers split into words', () => {
  expect(normalizeLabel('firstName')).toBe('first name')
  expect(normalizeLabel('ZIP_code*')).toBe('zip code')
  expect(kindFromSources(['', 'firstName'])).toBe('given-name')
  expect(kindFromSources(['Informe aqui', 'cep'])).toBe('postal-code')
})

test('a bare "Nome" is the first name only when the surname is asked apart', () => {
  expect(resolvePerson('person', true)).toBe('given-name')
  expect(resolvePerson('person', false)).toBe('full-name')
  expect(resolvePerson('email', true)).toBe('email')
  expect(resolvePerson(null, false)).toBeNull()
})

test("Chrome's autofill types map to families, unknown ones to none", () => {
  expect(familyOf('Full name')).toBe('full-name')
  expect(familyOf('Phone number city code')).toBe('tel')
  expect(familyOf('ZIP code')).toBe('postal-code')
  expect(familyOf('Street name')).toBe('street')
  expect(familyOf('House number')).toBe('house-number')
  expect(familyOf('Dependent locality')).toBe('neighborhood')
  expect(familyOf('')).toBeNull()
  expect(familyOf('Something new')).toBeNull()
})

test('the field name is the last token of an autocomplete value', () => {
  expect(fieldToken('section-a shipping tel webauthn')).toBe('tel')
  expect(fieldToken('  postal-code ')).toBe('postal-code')
  expect(fieldToken('')).toBeNull()
  expect(digitsOf('(11) 98765-4321')).toBe('11987654321')
})
