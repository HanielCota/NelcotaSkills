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
  tel: { tokens: ['tel-national', 'tel'], family: 'tel', keyboard: 'tel', sample: '(11) 98765-4321' },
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
  bday: { tokens: ['bday', 'bday-day', 'bday-month', 'bday-year'], family: null, keyboard: null, sample: null },
  'cc-number': { tokens: ['cc-number'], family: null, keyboard: 'numeric', sample: '4111 1111 1111 1111' },
  'cc-name': { tokens: ['cc-name', 'cc-given-name', 'cc-family-name'], family: null, keyboard: null, sample: null },
  'cc-exp': { tokens: ['cc-exp', 'cc-exp-month', 'cc-exp-year'], family: null, keyboard: 'numeric', sample: '12/30' },
  'cc-csc': { tokens: ['cc-csc'], family: null, keyboard: 'numeric', sample: '123' },
  otp: { tokens: ['one-time-code'], family: null, keyboard: 'numeric', sample: '123456' },
  username: { tokens: ['username', 'email'], family: null, keyboard: null, sample: null },
  'new-password': { tokens: ['new-password'], family: null, keyboard: null, sample: null },
  'current-password': { tokens: ['current-password'], family: null, keyboard: null, sample: null },
}

// What a label reads as: a kind, OTHER for a label that clearly asks for something no profile holds (the mother's
// name, a gift card), or null when nothing in it is known.
const OTHER = 'other'

type Reading = Kind | typeof OTHER | null

// Order matters: the first pattern that matches wins, so "número do cartão" is a card before it is a house number,
// "e-mail" is an e-mail before "endereço de e-mail" can read as a street, and "nome da mãe" is someone else's name
// before it can read as the person's own.
const PATTERNS: [RegExp, Reading][] = [
  [/estado civil|marital|nacionalidade|nationality|naturalidade/, OTHER],
  [/(pais|cidade|local|estado|uf) de nascimento|(place|country|city) of birth/, OTHER],
  [/cartao (presente|sus|de presente)|gift ?card|vale.?presente/, OTHER],
  [/codigo (do|de) pais|country code|\bddi\b/, OTHER],
  [/nome do meio|segundo nome|middle name/, OTHER],
  [/endereco (do site|web|ip)|\bweb ?site\b|\bsite\b|\burl\b|web address|ip address|homepage/, OTHER],
  [/(numero|n[o°º]) do cartao|card ?number|cc ?num|^cartao( de credito)?$/, 'cc-number'],
  [/(nome|impresso).*cartao|titular do cartao|name on (the )?card|cardholder/, 'cc-name'],
  [/validade|vencimento|expira|expiry|expiration|mm ?\/ ?(aa|yy)/, 'cc-exp'],
  [/\bcvv\b|\bcvc\b|codigo de seguranca|security code/, 'cc-csc'],
  [/codigo (de verificacao|enviado|sms|recebido)|one.?time|\botp\b|verification code/, 'otp'],
  [/\bcnpj\b/, 'cnpj'],
  [/\bcpf\b/, 'cpf'],
  [/nascimento|birth|aniversario/, 'bday'],
  [/e-?mail|endereco eletronico/, 'email'],
  [/(nova|crie|criar|repita|repetir|confirm\w*)( a| de| sua| uma)? senha|new password|create password|confirm password|repeat password/, 'new-password'],
  [/senha|password/, 'current-password'],
  [/usuario|username|user name|\blogin\b/, 'username'],
  [/telefone|celular|whats\s?app|\bfone\b|phone|mobile|\btel\b/, 'tel'],
  [/\bcep\b|\bzip\b|postal/, 'postal-code'],
  [/complemento|apartamento|\bapto\b|address line 2|line 2/, 'line2'],
  [/^(numero|n\.?[o°º]\.?|nro\.?|num\.?|number|house number)( d[aeo] (casa|imovel|endereco|residencia|predio))?$|^numero residencial$/, 'house-number'],
  [/bairro|neighbou?rhood|district/, 'neighborhood'],
  [/cidade|municipio|\bcity\b|\btown\b/, 'city'],
  [/\bestado\b|\buf\b|\bstate\b|province/, 'state'],
  [/^pais\b|country/, 'country'],
  [/^(nome da )?(empresa|organizacao)$|razao social|nome fantasia|^company( name)?$|^organi[sz]ation( name)?$|business name/, 'organization'],
  [/endereco|logradouro|\brua\b|avenida|street|address/, 'street'],
  [/nome e sobrenome|first and last name|nome completo|full ?name/, 'full-name'],
  [/sobrenome|last ?name|surname|family name/, 'family-name'],
  [/primeiro nome|first ?name|given name/, 'given-name'],
  [/\bnome (d[aeo]s?|de) \w+|\b(display|product|store|shop|pet|project|file|nick) ?name|apelido/, OTHER],
  [/\bnome\b|\bname\b/, 'person'],
]

// Lowercase, no accents, no required marks or other notes in parentheses, and camelCase or snake_case names split
// into words: "Celular (enviaremos um código SMS)" asks for a phone.
export const normalizeLabel = (text: string) =>
  text
    .replaceAll(/([a-z])([A-Z])/g, '$1 $2')
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replaceAll(/\([^)]*\)/g, ' ')
    .replaceAll(/[_*:]+/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()

const readPart = (label: string): Reading => {
  for (const [pattern, reading] of PATTERNS) {
    if (pattern.test(label)) return reading
  }

  return null
}

const keyboardOf = (reading: Reading) => (reading === null || reading === OTHER ? undefined : KINDS[reading].keyboard)

// "E-mail ou telefone" takes either: no one keyboard or token is right for it. "CPF ou CNPJ" takes two values typed
// the same way, so it keeps the keyboard both need.
const readAlternatives = (parts: string[]): Reading => {
  const readings = parts.map(readPart)
  const first = readings[0] ?? null

  if (readings.some((reading) => reading === null || reading === OTHER)) return OTHER

  if (readings.every((reading) => keyboardOf(reading) === keyboardOf(first))) return first


  return OTHER
}

const readLabel = (text: string): Reading => {
  const label = normalizeLabel(text)

  if (label === '') return null


  const parts = label.split(/ ou | or /)

  return parts.length > 1 ? readAlternatives(parts) : readPart(label)
}

export const kindOf = (text: string): Kind | null => {
  const reading = readLabel(text)

  return reading === OTHER ? null : reading
}

// The first source that names a kind: the label people read, then the name and id developers wrote.
// A label that clearly asks for something else ends the search: "Nome da mãe" with name="nome" is not the person's name.
export const kindFromSources = (sources: string[]): Kind | null => {
  for (const source of sources) {
    const reading = readLabel(source)

    if (reading === OTHER) return null

    if (reading !== null) return reading
  }

  return null
}

export const resolvePerson = (kind: Kind | null, hasFamilyName: boolean): Kind | null => {
  if (kind !== 'person') return kind


  return hasFamilyName ? 'given-name' : 'full-name'
}

const CARD_DETAILS = new Set<Kind | null>(['cc-exp', 'cc-csc', 'cc-name'])

// A field read on its own can mean two things; the form it sits in decides.
// - A bare "Nome" is the first name when the form asks for the surname apart, and the full name otherwise.
// - An expiry date, a security code or a cardholder only count as card fields in a form that asks for a card number;
//   "Data de validade" in a coupon form is not a card's.
// - A bare "Número" next to an expiry and a security code, with no street, is the card number (Number / Expiry / CVC).
export const resolveForm = (kinds: (Kind | null)[]): (Kind | null)[] => {
  const cardPair = kinds.includes('cc-exp') && kinds.includes('cc-csc')
  const isCardForm = kinds.includes('cc-number') || cardPair
  const numberIsCard = cardPair && !kinds.includes('street')

  return kinds.map((kind) => {
    if (kind === 'person') return resolvePerson(kind, kinds.includes('family-name'))

    if (CARD_DETAILS.has(kind)) return isCardForm ? kind : null


    return kind === 'house-number' && numberIsCard ? 'cc-number' : kind
  })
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
