import { definePlugin } from '@oxlint/plugins'

import { noElse, noEmptyBody, earlyReturn } from './control-flow.ts'
import { requireValidator } from './require-validator.ts'
import { serverImport } from './server-import.ts'
import { spacing } from './spacing.ts'
import { noUiLiterals } from './ui-literals.ts'

/** @public Loaded by Oxlint through jsPlugins in oxlint.config.ts. */
export default definePlugin({
  meta: { name: 'quality' },
  rules: {
    'no-else': noElse,
    'no-empty-body': noEmptyBody,
    'early-return': earlyReturn,
    'require-validator': requireValidator,
    'server-import': serverImport,
    'no-ui-literals': noUiLiterals,
    spacing,
  },
})
