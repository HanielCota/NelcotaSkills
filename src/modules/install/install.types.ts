import type { TranslationKey } from '#shared/i18n'

export type Agent = {
  /** The skills CLI name of the agent, as in `npx skills add ... -a <id>`. */
  id: string
  label: TranslationKey
  /** Where the CLI puts the skill inside the project. */
  folder: TranslationKey
  /** The official logo, from public/brands. */
  logo: string
}
