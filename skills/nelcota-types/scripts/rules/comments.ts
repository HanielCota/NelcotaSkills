// Comments that switch the checker off: @ts-ignore and @ts-nocheck hide errors; a bare @ts-expect-error hides why.

import { draft, type Draft } from './context.ts'

const IGNORE = /\/\/\s*@ts-(ignore|nocheck)\b|\/\*+\s*@ts-(ignore|nocheck)\b/g
const BARE_EXPECT = /\/\/\s*@ts-expect-error[ \t]*$|\/\*+\s*@ts-expect-error\s*\*\//gm

export const scanComments = (text: string): Draft[] => {
  const ignored = [...text.matchAll(IGNORE)].map((match) =>
    draft('ts-ignore', match.index, `\`@ts-${match[1] ?? match[2] ?? 'ignore'}\` hides whatever error is here now, and any added later`),
  )
  const bare = [...text.matchAll(BARE_EXPECT)].map((match) => draft('bare-expect-error', match.index, '`@ts-expect-error` with no reason: nobody can tell which error it expects, or whether it is still wanted'))

  return [...ignored, ...bare]
}
