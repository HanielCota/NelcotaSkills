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
| Validade | `cc-exp` | `inputmode="numeric"` |
| CVV | `cc-csc` | `inputmode="numeric"` |
| Código recebido por SMS | `one-time-code` | `inputmode="numeric"` |
| Senha (entrar) / (criar) | `current-password` / `new-password` | |

A second address (billing) gets a section: `autocomplete="billing postal-code"`.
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

In React, a controlled input formats in `onChange` and stores the formatted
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
  <input id="cep" inputmode="numeric" autocomplete="postal-code" aria-describedby="cep-erro" aria-invalid="true">
  <p id="cep-erro">Digite os 8 números do CEP.</p>
</form>
```

- The message says what to do, not only that something is wrong.
- `aria-describedby` points at it; `aria-invalid="true"` while it shows.
- On submit, focus the first invalid field (or an error summary with links).
- Validate on `blur` or submit. After an error shows, clear it on `input` as
  soon as the value is right.

## Submitting

```ts
let pending = false

form.addEventListener('submit', async (event) => {
  event.preventDefault()

  if (pending) return

  pending = true
  button.setAttribute('aria-disabled', 'true')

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
- The alert region (`role="alert"`) is in the page from the start, empty, so the
  message is announced when its text changes.
- Reset only after a success.
