// File names for run screenshots. A run name holds its route when there are several ("baseline@375 /a/b"); the
// characters a file name cannot hold are replaced, so two routes could end up with one name ("/a/b" and "/a-b").
// A name that had to change carries a short hash of the original, which keeps every run's file its own.

const UNSAFE = /[^\w@.-]+/g

// FNV-1a, 32 bits, as 8 hex digits.
const hashOf = (text: string) => {
  let hash = 0x81_1c_9d_c5

  for (let index = 0; index < text.length; index += 1) hash = Math.imul(hash ^ text.charCodeAt(index), 0x01_00_01_93) >>> 0

  return hash.toString(16).padStart(8, '0')
}

export const fileStem = (name: string) => {
  const safe = name.replace(UNSAFE, '-')

  return safe === name ? name : `${safe}-${hashOf(name)}`
}
