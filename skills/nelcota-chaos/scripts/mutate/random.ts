// A seeded random source: the same seed gives the same chaos, so a re-audit measures the fix and nothing else.

// Mulberry32: tiny, fast and good enough to pick strings and rows.
export const createRandom = (seed: number) => {
  const state = { value: seed >>> 0 }

  return () => {
    state.value = (state.value + 0x6d_2b_79_f5) >>> 0

    let mixed = state.value

    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)

    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296
  }
}

// One seed per run and purpose, so adding a scenario never reshuffles another one.
export const seedFor = (seed: number, text: string) => {
  let hash = seed >>> 0

  for (let index = 0; index < text.length; index += 1) hash = Math.imul(hash ^ text.charCodeAt(index), 16_777_619) >>> 0

  return hash
}

export const pick = <T>(random: () => number, list: readonly T[]): T | undefined => list[Math.floor(random() * list.length)]
