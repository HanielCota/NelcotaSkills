// Where an element comes from, when the page tells: React, Vue and Svelte dev builds, or data attributes.

type DebugSource = { fileName?: string; lineNumber?: number }

type Fiber = {
  return: Fiber | null
  type: unknown
  _debugSource?: DebugSource | null
  _debugStack?: unknown
}

const SOURCE_ATTRIBUTES = ['data-slot', 'data-component', 'data-testid']
const FRAMEWORK_FRAME = /node_modules|react-dom|react_jsx|react-stack|chunk-|\/@vite\/|\/@react-refresh/
const FRAME_LOCATION = /\(?((?:https?|file):\/\/[^\s)]+?):(\d+):\d+\)?\s*$/
const MAX_CLIMB = 12

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null

const propOf = (obj: object, key: string): unknown => Reflect.get(obj, key)

const stringProp = (obj: object, key: string): string | null => {
  const value = propOf(obj, key)

  return typeof value === 'string' && value !== '' ? value : null
}

const numberProp = (obj: object, key: string): number | null => {
  const value = propOf(obj, key)

  return typeof value === 'number' ? value : null
}

const isFiber = (value: unknown): value is Fiber => isObject(value) && 'return' in value && 'type' in value

const fiberOf = (el: Element): Fiber | null => {
  const key = Object.keys(el).find((name) => name.startsWith('__reactFiber$'))

  if (key === undefined) return null


  const value: unknown = Reflect.get(el, key)

  return isFiber(value) ? value : null
}

const nameOfFunction = (type: { displayName?: string; name?: string }) => {
  if (type.displayName !== undefined) return type.displayName


  return type.name === undefined || type.name === '' ? null : type.name
}

const nameOfType = (type: unknown, depth: number): string | null => {
  if (typeof type === 'function') return nameOfFunction(type)

  if (!isObject(type) || depth > 2) return null


  const displayName = stringProp(type, 'displayName')

  if (displayName !== null) return displayName


  return nameOfType(propOf(type, 'render') ?? propOf(type, 'type'), depth + 1)
}

// The first frame of the app in a React 19 _debugStack: where the JSX was written.
export const frameFromStack = (stack: string): string | null => {
  for (const line of stack.split('\n').slice(1)) {
    const match = FRAME_LOCATION.exec(line)

    if (match === null || FRAMEWORK_FRAME.test(line)) continue


    const url = (match[1] ?? '').replace(/^(?:https?|file):\/\/[^/]*/, '').replace(/\?.*$/, '')

    return `${url.replace(/^\//, '')}:${match[2] ?? ''}`
  }

  return null
}

const fiberLocation = (fiber: Fiber): string | null => {
  const source = fiber._debugSource

  if (source?.fileName !== undefined) return `${source.fileName}:${String(source.lineNumber ?? '')}`


  const stack = fiber._debugStack

  if (stack instanceof Error && typeof stack.stack === 'string') return frameFromStack(stack.stack)


  return null
}

const reactSource = (el: Element): string | null => {
  const host = fiberOf(el)

  if (host === null) return null


  const location = fiberLocation(host)
  let fiber: Fiber | null = host.return

  for (let step = 0; fiber !== null && step < MAX_CLIMB; step += 1) {
    const name = nameOfType(fiber.type, 0)

    if (name !== null) return [name, location ?? fiberLocation(fiber)].filter((part) => part !== null).join(' · ')

    fiber = fiber.return
  }

  return location
}

const vueSource = (el: Element): string | null => {
  const component: unknown = Reflect.get(el, '__vueParentComponent')

  if (!isObject(component)) return null


  const type = propOf(component, 'type')

  if (!isObject(type)) return null


  const parts = [stringProp(type, '__name') ?? stringProp(type, 'name'), stringProp(type, '__file')].filter((part) => part !== null)

  return parts.length === 0 ? null : parts.join(' · ')
}

const svelteSource = (el: Element): string | null => {
  const meta: unknown = Reflect.get(el, '__svelte_meta')

  if (!isObject(meta)) return null


  const loc = propOf(meta, 'loc')

  if (!isObject(loc)) return null


  const file = stringProp(loc, 'file')

  return file === null ? null : `${file}:${String((numberProp(loc, 'line') ?? 0) + 1)}`
}

const attributeSource = (el: Element): string | null => {
  const name = SOURCE_ATTRIBUTES.find((attribute) => el.hasAttribute(attribute))

  return name === undefined ? null : `${name}=${el.getAttribute(name) ?? ''}`
}

// The element itself first, then up to a few ancestors: a host div often has no component of its own.
export const sourceOf = (el: Element): string | null => {
  let current: Element | null = el

  for (let step = 0; current !== null && step < 4; step += 1) {
    const found = reactSource(current) ?? vueSource(current) ?? svelteSource(current) ?? attributeSource(current)

    if (found !== null) return found

    current = current.parentElement
  }

  return null
}
