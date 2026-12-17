// Where an element comes from in the code, when a dev build says so: test ids and locator attributes, then the
// component name and file from React (fiber debug stack), Vue (__file) or Svelte (__svelte_meta). Best effort.

const ATTRIBUTES = ['data-component', 'data-testid', 'data-test-id', 'data-cy', 'data-qa']
const PATH_ATTRIBUTES = ['data-insp-path', 'data-inspector-relative-path', 'data-source', 'data-locator']
const MAX_LEVELS = 6
const MAX_FIBERS = 30

// Frames from the framework or the bundler, never the user's component.
const INTERNAL_FRAME = /node_modules|react-dom|react\.development|react-jsx|jsx-dev-runtime|react-stack-top-frame|\/\.vite\/deps\//

const field = (value: unknown, key: string): unknown => (typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined)

const shortPath = (url: string) => url.replace(/^[a-z]+:\/\/[^/]+/i, '').replace(/[?#].*?(?=:\d+(?::\d+)?$)/, '').replace(/^\/+/, '')

const firstUserFrame = (stack: string) => {
  for (const line of stack.split('\n').slice(1)) {
    const match = /\(?((?:https?|file):\/\/[^\s)]+?):(\d+):\d+\)?\s*$/.exec(line)

    if (match !== null && !INTERNAL_FRAME.test(line)) return `${shortPath(match[1] ?? '')}:${match[2] ?? ''}`
  }

  return null
}

const nameOf = (type: unknown) => {
  const name = field(type, 'displayName') ?? field(type, 'name')

  return typeof name === 'string' && name !== '' ? name : null
}

const isComponent = (type: unknown) => typeof type === 'function' || (typeof type === 'object' && type !== null && typeof field(type, 'render') === 'function')

const fiberLocation = (fiber: unknown) => {
  const stack = field(field(fiber, '_debugStack'), 'stack')

  if (typeof stack === 'string') return firstUserFrame(stack)


  const source = field(fiber, '_debugSource')
  const file = field(source, 'fileName')

  return typeof file === 'string' ? `${shortPath(file)}:${String(field(source, 'lineNumber'))}` : null
}

const reactSource = (el: Element) => {
  const key = Object.keys(el).find((name) => name.startsWith('__reactFiber$'))
  let fiber: unknown = key === undefined ? undefined : Reflect.get(el, key)
  const location = fiberLocation(fiber)

  for (let step = 0; step < MAX_FIBERS && fiber !== undefined && fiber !== null; step += 1) {
    const type = field(fiber, 'type')
    const name = isComponent(type) ? nameOf(type) : null

    if (name !== null) return location === null ? name : `${name} (${location})`

    fiber = field(fiber, 'return')
  }

  return location
}

const vueSource = (el: Element) => {
  const type = field(field(el, '__vueParentComponent'), 'type')
  const file = field(type, '__file')
  const name = field(type, '__name')

  if (typeof file === 'string') return typeof name === 'string' ? `${name} (${shortPath(file)})` : shortPath(file)


  return null
}

const svelteSource = (el: Element) => {
  const location = field(field(el, '__svelte_meta'), 'loc')
  const file = field(location, 'file')

  return typeof file === 'string' ? `${shortPath(file)}:${String(field(location, 'line'))}` : null
}

const attributeSource = (el: Element) => {
  const path = PATH_ATTRIBUTES.map((name) => el.getAttribute(name)).find((value): value is string => value !== null)

  if (path !== undefined) return shortPath(path)


  const named = ATTRIBUTES.find((name) => el.hasAttribute(name))

  return named === undefined ? null : `[${named}="${el.getAttribute(named) ?? ''}"]`
}

const sourceAt = (el: Element) => attributeSource(el) ?? reactSource(el) ?? vueSource(el) ?? svelteSource(el)

export const sourceOf = (el: Element): string | null => {
  let current: Element | null = el

  for (let level = 0; level < MAX_LEVELS && current !== null && current !== document.body; level += 1) {
    const found = sourceAt(current)

    if (found !== null) return found

    current = current.parentElement
  }

  return null
}
