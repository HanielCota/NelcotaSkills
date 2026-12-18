# Fixing forms with the platform

## Tokens for Brazilian forms

| Label | `autocomplete` | Keyboard |
|---|---|---|
| Nome completo | `name` | |
| Nome / Sobrenome | `given-name` / `family-name` | |
| E-mail | `email` (`username` on a sign-in) | `type="email"` |
| Celular, Telefone, WhatsApp | `tel-national` (or `tel` with `+55`) | `type="tel"` |
| CEP | `postal-code` | `inputmode="numeric"` |
| Endereço, Logradouro, Rua | `address-line1` | |
| Número | none: label it "Número", right after the street | |
| Complemento | `address-line2` | |
| Bairro | `address-level3` | |
| Cidade | `address-level2` | |
| Estado, UF | `address-level1` | |
| País | `country` (a select) or `country-name` | |
| Empresa, Razão social | `organization` | |
| CPF, CNPJ | none | `inputmode="numeric"` |
| Data de nascimento | `bday` (or `bday-day`, `bday-month`, `bday-year`) | |
| Número do cartão | `cc-number` | `inputmode="numeric"` |
| Nome no cartão | `cc-name` | |
| Validade (MM/AA) | `cc-exp` (or `cc-exp-month`, `cc-exp-year`) | `inputmode="numeric"`: the numeric pad has no "/", so the mask writes it |
| CVV | `cc-csc` | `inputmode="numeric"` |
| Código recebido por SMS | `one-time-code` | `inputmode="numeric"` |
| Senha (entrar) / (criar) | `current-password` / `new-password` | |

A second address on the same form (billing next to shipping) says which it is
before the field name: `autocomplete="shipping postal-code"`, `"billing postal-code"`.
Two unrelated groups of the same fields get `section-*` names first:
`"section-pagador postal-code"`.
Do not invent tokens (`"cep"`, `"cpf"`): browsers ignore an unknown token, so it
only looks like a fix, and the field is left to each browser's guess.

## Masks that survive typing, paste and autofill

Format from the digits of the whole value on every `input` event. Never block
keys on `keydown`, never cut with a `maxlength` shorter than the formatted value,
and drop the country code autofill writes before keeping the national digits:

```ts
const formatPhone = (value: string) => {
  const digits = value.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '').slice(0, 11)

  if (digits.length < 10) return digits

  return digits.replace(/(\d{2})(\d{4,5})(\d{4})/, '($1) $2-$3')
}

input.addEventListener('input', () => {
  const formatted = formatPhone(input.value)

  if (formatted !== input.value) input.value = formatted
})
```

Writing `input.value` puts the caret at the end. That is right while the person
types at the end; when they edit in the middle, count the digits before the
caret, format, and put the caret back after the same number of digits.

In React and Vue, a controlled input formats in `onChange` (or the `v-model`
handler) and stores the formatted
value in state; a script that writes `input.value` behind React's back leaves
the state, and the submitted value, behind. Masking libraries must be checked
with this audit like any other code: several still format on `keydown`.

`type="number"` is for quantities. For CEP, CPF, phone and card numbers use
`type="text"` (or `tel`) with `inputmode="numeric"`: the keyboard is the same,
leading zeros and dashes stay.

## Errors

The browser's own validation is accessible, focuses the first invalid field and
needs no code: `required`, `type="email"`, `pattern`, `minlength`. Style it with
`:user-invalid`, which waits until the person has interacted.

When the design needs its own messages, do all of it:

```html
<form novalidate>
  <label for="cep">CEP</label>
  <input id="cep" inputmode="numeric" autocomplete="postal-code" required aria-describedby="cep-erro" aria-invalid="true">
  <p id="cep-erro">Digite os 8 números do CEP.</p>
</form>
```

The field as it is while its error shows.

- The message says what to do, not only that something is wrong.
- `aria-describedby` points at it; `aria-invalid="true"` is set while it shows
  and removed when the value is right.
- Keep `required` even with `novalidate`: screen readers still announce the
  field as required.
- On submit, focus the first invalid field (or an error summary with links).
- Validate on `blur` or submit. After an error shows, clear it on `input` as
  soon as the value is right.

## Submitting

```html
<form id="pedido" action="/api/pedido" method="post">
  …
  <p id="pedido-aviso" role="alert"></p>
  <button type="submit">Enviar pedido</button>
</form>
```

```ts
const form = document.getElementById('pedido') as HTMLFormElement
const button = form.querySelector('button[type="submit"]')!
const alertRegion = document.getElementById('pedido-aviso')!
let pending = false

form.addEventListener('submit', async (event) => {
  event.preventDefault()

  if (pending) return

  pending = true
  button.setAttribute('aria-disabled', 'true')
  // Cleared first, so the same message after a second failure is announced again.
  alertRegion.textContent = ''

  const response = await fetch(form.action, { method: 'POST', body: new FormData(form) }).catch(() => null)

  pending = false
  button.removeAttribute('aria-disabled')

  if (response === null || !response.ok) {
    alertRegion.textContent = 'Não conseguimos enviar agora. Seus dados continuam aqui: tente de novo.'

    return
  }

  form.reset()
})
```

- Handle `submit` on a `<form>`, not `click` on a button: Enter, the button and
  assistive technology all go through it.
- `aria-disabled` keeps the button focusable and announced; `disabled` drops
  focus to the page.
- `form.action` is the `action` attribute as a full URL; without one it is the
  page itself. Set it, or pass the API URL to `fetch`.
- The alert region (`role="alert"`) is in the page from the start, empty, so the
  message is announced when its text changes. Do not hide it with
  `display: none` while empty: a region outside the accessibility tree is not
  reliably announced. Empty, it takes no room anyway.
- Reset only after a success.
