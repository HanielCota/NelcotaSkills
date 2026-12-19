# Checking input at the boundary

A boundary is where a value enters the program without the compiler having
seen it made: a network response, a parsed string, storage, the environment, a
message from another window, a form, a caught error. Check it there, once, and
every line after works with a type that is true.

## Contents

- [Where input enters](#where-input-enters)
- [With a schema library](#with-a-schema-library)
- [With a type guard](#with-a-type-guard)
- [What a check must do](#what-a-check-must-do)

## Where input enters

| Source | Its type | Check |
|---|---|---|
| `await res.json()`, `axios` `.data` | `any` | the response body, before anything reads it |
| `JSON.parse(text)` | `any` | right after parsing |
| `localStorage.getItem(key)` | `string \| null` | null first, then parse and check: old versions of the app stored other shapes |
| `process.env.NAME`, `import.meta.env` | `string \| undefined` | once, at startup, into a typed config object |
| `URLSearchParams`, route params | `string \| null` | parse into the type the page needs; a bad value is a 400 or a default the product agrees with |
| `FormData.get(name)` | `FormDataEntryValue \| null` | `typeof value === 'string'`, then the field's rules |
| `window.postMessage`, `MessageEvent.data` | `any` | `event.origin` first, then the shape |
| `catch (error)` | `unknown` | `error instanceof Error`; anything else is `String(error)` |
| an untyped library | `any` | where its result enters your code |

## With a schema library

Use the one the project already depends on; the report's `fixes` names it.
Take the type from the schema instead of writing it twice.

| Library | Check | Type |
|---|---|---|
| zod | `Order.parse(value)` (throws), `Order.safeParse(value)` | `z.infer<typeof Order>` |
| valibot | `v.parse(Order, value)`, `v.safeParse(Order, value)` | `v.InferOutput<typeof Order>` |
| arktype | `Order.assert(value)`, or `Order(value)` and check `instanceof type.errors` | `typeof Order.infer` |
| typebox | `Value.Parse(Order, value)` (`typebox/value`) | `Static<typeof Order>` |
| effect | `Schema.decodeUnknownSync(Order)(value)` | `typeof Order.Type` |
| yup | `order.validateSync(value)` | `InferType<typeof order>` |
| superstruct | `create(value, Order)` | `Infer<typeof Order>` |

```ts
// zod
const Order = z.object({ id: z.string(), status: z.enum(['open', 'paid']), total: z.number() })
type Order = z.infer<typeof Order>

export const loadOrder = async (id: string) => {
  const res = await fetch(`/api/orders/${id}`)

  return Order.parse(await res.json())
}
```

If the type already exists and many files import it, keep it and check the
schema against it instead of replacing it: `const Order = z.object({...})
satisfies z.ZodType<OrderType>`. One source of truth either way.

## With a type guard

With no schema library, write a guard that checks every field the code reads,
and nothing it does not. Do not add a library without asking the user.

```ts
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const STATUSES = ['open', 'paid', 'shipped'] as const

const isStatus = (value: unknown): value is Order['status'] => STATUSES.some((status) => status === value)

export const isOrder = (value: unknown): value is Order =>
  isRecord(value) && typeof value['id'] === 'string' && isStatus(value['status']) && typeof value['total'] === 'number'
```

A guard is a claim too: TypeScript trusts its `value is Order` as much as it
trusts a cast. Read it against the type field by field, and give it a test with
a value it must reject.

## What a check must do

- **Reject loudly.** Throw an error that names the input (`GET /api/orders:
  unexpected shape`), or return `null` or a `Result` the caller must handle. A
  silent default (`?? []`) turns a broken response into an empty screen.
- **Check once.** At the boundary, not again in every component. Inside the
  program the type is now true; checking again only hides where it was wrong.
- **Check what the code reads.** A response with extra fields is fine. A field
  the code reads and the server may leave out is optional in the type, and the
  code handles it.
- **Keep the error visible.** Log or report it where the project reports
  errors; a crash at the boundary with a clear message beats a wrong value
  three screens later.
