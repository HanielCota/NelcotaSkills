import { defineConfig } from 'oxfmt'

export default defineConfig({
  printWidth: 96,
  tabWidth: 2,
  useTabs: false,
  semi: false,
  singleQuote: true,
  jsxSingleQuote: false,
  trailingComma: 'all',
  arrowParens: 'always',
  bracketSameLine: false,
  singleAttributePerLine: true,
  endOfLine: 'lf',
  sortImports: {},
  sortTailwindcss: { stylesheet: './src/styles/global.css', functions: ['cx'] },
  ignorePatterns: [
    '**/node_modules/**',
    '**/dist/**',
    '**/.output/**',
    '**/.tanstack/**',
    '**/coverage/**',
    '**/test-results/**',
    'src/routeTree.gen.ts',
    'src/core/__fixtures__/**',
    'skills/**',
    // Copied byte for byte into the skills, so it keeps their style too.
    'kit/**',
    'CLAUDE.md',
    'bun.lock',
  ],
})
