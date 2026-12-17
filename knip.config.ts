import type { KnipConfig } from 'knip'

// Framework files are entries of our own, so an unexpected export beside the one each
// convention loads is still reported. Mark the loaded export with a @public JSDoc tag.
const config = {
  entry: ['src/router.tsx!', 'tools/*/*.ts', 'src/**/*.test.{ts,tsx}'],
  project: ['src/**/*.{ts,tsx,css}!', 'tools/**/*.ts', '*.ts'],
  includeEntryExports: true,
  ignoreIssues: {
    // The router generator owns this file and exports every route for the build.
    'src/routeTree.gen.ts': ['exports', 'types'],
  },
  ignoreDependencies: [
    // Started as a separate process by tools/tailwind.
    '@tailwindcss/language-server',
    // Declarations required by skipLibCheck: false.
    '@types/babel__core',
    // Ships with @types/bun; the root profile loads only its test globals.
    'bun-types',
  ],
} satisfies KnipConfig

export default config
