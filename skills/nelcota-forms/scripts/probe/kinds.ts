// What a field asks for, read from its label, name or id the way a person reads it, in Portuguese or English.
// No DOM here: the CLI imports this file as it is, and the page gets the same copy inside the probe.

export type Kind =
  | 'person'
  | 'full-name'
  | 'given-name'
  | 'family-name'
  | 'email'
  | 'tel'
  | 'postal-code'
  | 'street'
  | 'line2'
  | 'house-number'
  | 'neighborhood'
  | 'city'
  | 'state'
  | 'country'
  | 'organization'
  | 'cpf'
  | 'cnpj'
  | 'bday'
  | 'cc-number'
  | 'cc-name'
  | 'cc-exp'
  | 'cc-csc'
  | 'otp'
  | 'username'
  | 'new-password'
  | 'current-password'

// The family Chrome's autofill reports for a field, read from its autofillType.
export type Family =
  | 'full-name'
  | 'given-name'
  | 'family-name'
  | 'email'
  | 'tel'
  | 'postal-code'
  | 'street'
  | 'line2'
  | 'house-number'
  | 'neighborhood'
  | 'city'
  | 'state'
  | 'country'
  | 'organization'

export type Keyboard = 'email' | 'tel' | 'numeric'

export type KindInfo = {
  // Accepted autocomplete field names; the first is the one to write.
  tokens: string[]
  // What Chrome should recognize it as; null when no saved address fills it.
  family: Family | null
  keyboard: Keyboard | null
  // A value people paste or type, formatted as they have it; null when the value is not a run of digits.
  sample: string | null
}

export const KINDS: Record<Kind, KindInfo> = {
  person: { tokens: ['name', 'given-name'], family: 'full-name', keyboard: null, sample: null },
  'full-name': { tokens: ['name'], family: 'full-name', keyboard: null, sample: null },
  'given-name': { tokens: ['given-name'], family: 'given-name', keyboard: null, sample: null },
  'family-name': { tokens: ['family-name'], family: 'family-name', keyboard: null, sample: null },
  email: { tokens: ['email', 'username'], family: 'email', keyboard: 'email', sample: null },
  tel: { tokens: ['tel', 'tel-national'], family: 'tel', keyboard: 'tel', sample: '(11) 98765-4321' },
  'postal-code': { tokens: ['postal-code'], family: 'postal-code', keyboard: 'numeric', sample: '01310-100' },
  street: { tokens: ['address-line1', 'street-address'], family: 'street', keyboard: null, sample: null },
  line2: { tokens: ['address-line2'], family: 'line2', keyboard: null, sample: null },
  // No autocomplete token exists for it: Chrome fills it from its own Brazilian rules, next to a street field.
  'house-number': { tokens: [], family: 'house-number', keyboard: null, sample: null },
  neighborhood: { tokens: ['address-level3'], family: 'neighborhood', keyboard: null, sample: null },
  city: { tokens: ['address-level2'], family: 'city', keyboard: null, sample: null },
  state: { tokens: ['address-level1'], family: 'state', keyboard: null, sample: null },
  country: { tokens: ['country', 'country-name'], family: 'country', keyboard: null, sample: null },
  organization: { tokens: ['organization'], family: 'organization', keyboard: null, sample: null },
  cpf: { tokens: [], family: null, keyboard: 'numeric', sample: '123.456.789-09' },
  cnpj: { tokens: [], family: null, keyboard: 'numeric', sample: '12.345.678/0001-95' },
  bday: { tokens: ['bday'], family: null, keyboard: null, sample: null },
  'cc-number': { tokens: ['cc-number'], family: null, keyboard: 'numeric', sample: '4111 1111 1111 1111' },
  'cc-name': { tokens: ['cc-name'], family: null, keyboard: null, sample: null },
  'cc-exp': { tokens: ['cc-exp'], family: null, keyboard: 'numeric', sample: '12/30' },
  'cc-csc': { tokens: ['cc-csc'], family: null, keyboard: 'numeric', sample: '123' },
  otp: { tokens: ['one-time-code'], family: null, keyboard: 'numeric', sample: '123456' },
  username: { tokens: ['username', 'email'], family: null, keyboard: null, sample: null },
  'new-password': { tokens: ['new-password'], family: null, keyboard: null, sample: null },
  'current-password': { tokens: ['current-password'], family: null, keyboard: null, sample: null },
}

// Order matters: the first pattern that matches wins, so "número do cartão" is a card before it is a house number
// and "e-mail" is an e-mail before "endereço de e-mail" can read as a street.
const PATTERNS: [RegExp, Kind | null][] = [
  [/estado civil|marital/, null],
  [/(numero|n[o°º]) do cartao|card ?number|cc ?num|^cartao$/, 'cc-number'],
  [/(nome|impresso).*cartao|titular|name on card|cardholder/, 'cc-name'],
  [/validade|vencimento|expira|expiry|expiration|mm ?\/ ?aa/, 'cc-exp'],
  [/\bcvv\b|\bcvc\b|codigo de seguranca|security code/, 'cc-csc'],
  [/codigo (de verificacao|enviado|sms|recebido)|one.?time|\botp\b|verification code/, 'otp'],
  [/\bcnpj\b/, 'cnpj'],
  [/\bcpf\b/, 'cpf'],
  [/nascimento|birth|aniversario/, 'bday'],
  [/e-?mail/, 'email'],
  [/(nova|crie|criar|repita|confirm\w*) (a |sua |uma )?senha|new password|create password|confirm password/, 'new-password'],
  [/senha|password/, 'current-password'],
  [/usuario|username|user name|\blogin\b/, 'username'],
  [/telefone|celular|whats\s?app|\bfone\b|phone|mobile|\btel\b/, 'tel'],
  [/\bcep\b|\bzip\b|postal/, 'postal-code'],
  [/complemento|apartamento|\bapto\b|address line 2|line 2/, 'line2'],
  [/^(numero|n[o°º]\.?|nro\.?|num\.?|number|house number)$/, 'house-number'],
  [/bairro|neighbou?rhood|district/, 'neighborhood'],
  [/cidade|municipio|\bcity\b|\btown\b/, 'city'],
  [/\bestado\b|\buf\b|\bstate\b|province/, 'state'],
  [/\bpais\b|country/, 'country'],
  [/empresa|razao social|company|organi[sz]ation|organizacao/, 'organization'],
  [/endereco|logradouro|\brua\b|avenida|street|address/, 'street'],
  [/sobrenome|last ?name|surname|family name/, 'family-name'],
  [/primeiro nome|first ?name|given name/, 'given-name'],
  [/nome completo|full ?name/, 'full-name'],
  [/\bnome\b|\bname\b/, 'person'],
]

// Lowercase, no accents, no required marks, and camelCase or snake_case names split into words.
export const normalizeLabel = (text: string) =>
  text
    .replaceAll(/([a-z])([A-Z])/g, '$1 $2')
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replaceAll(/[_*:]+|\(obrigatorio\)|\(opcional\)|\(required\)|\(optional\)/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

export const kindOf = (text: string): Kind | null => {
  const label = normalizeLabel(text)

  if (label === '') return null


  for (const [pattern, kind] of PATTERNS) {
    if (pattern.test(label)) return kind
  }

  return null
}

// The first source that names a kind: the label people read, then the name and id developers wrote.
export const kindFromSources = (sources: string[]): Kind | null => {
  for (const source of sources) {
    const kind = kindOf(source)

    if (kind !== null) return kind
  }

  return null
}

// A bare "Nome" is the first name when the same form asks for the surname apart, and the full name otherwise.
export const resolvePerson = (kind: Kind | null, hasFamilyName: boolean): Kind | null => {
  if (kind !== 'person') return kind


  return hasFamilyName ? 'given-name' : 'full-name'
}

const CHROME_FAMILIES: [RegExp, Family][] = [
  [/^full name$/i, 'full-name'],
  [/^first name$/i, 'given-name'],
  [/^last name$/i, 'family-name'],
  [/^email/i, 'email'],
  [/^phone/i, 'tel'],
  [/^zip|postal/i, 'postal-code'],
  [/^address line 1$|^street address$|^street name$/i, 'street'],
  [/^address line 2$|subpremise|apartment/i, 'line2'],
  [/house number/i, 'house-number'],
  [/dependent locality|neighborhood/i, 'neighborhood'],
  [/^city$/i, 'city'],
  [/^state$/i, 'state'],
  [/^country$/i, 'country'],
  [/^company/i, 'organization'],
]

// Chrome names types for people ("ZIP code", "Phone number city code"); an unknown name is no family.
export const familyOf = (autofillType: string): Family | null => {
  for (const [pattern, family] of CHROME_FAMILIES) {
    if (pattern.test(autofillType.trim())) return family
  }

  return null
}

// Every autocomplete field name in the HTML standard.
export const FIELD_TOKENS = new Set([
  'name', 'honorific-prefix', 'given-name', 'additional-name', 'family-name', 'honorific-suffix', 'nickname',
  'username', 'new-password', 'current-password', 'one-time-code', 'organization-title', 'organization',
  'street-address', 'address-line1', 'address-line2', 'address-line3', 'address-level4', 'address-level3',
  'address-level2', 'address-level1', 'country', 'country-name', 'postal-code', 'cc-name', 'cc-given-name',
  'cc-additional-name', 'cc-family-name', 'cc-number', 'cc-exp', 'cc-exp-month', 'cc-exp-year', 'cc-csc', 'cc-type',
  'transaction-currency', 'transaction-amount', 'language', 'bday', 'bday-day', 'bday-month', 'bday-year', 'sex',
  'url', 'photo', 'tel', 'tel-country-code', 'tel-national', 'tel-area-code', 'tel-local', 'tel-local-prefix',
  'tel-local-suffix', 'tel-extension', 'email', 'impp',
])

// The field name inside an autocomplete value: "section-a shipping tel webauthn" is "tel".
export const fieldToken = (autocomplete: string): string | null => {
  const tokens = autocomplete.toLowerCase().trim().split(/\s+/).filter((token) => token !== '' && token !== 'webauthn')

  return tokens.at(-1) ?? null
}

export const digitsOf = (text: string) => text.replaceAll(/\D/g, '')
