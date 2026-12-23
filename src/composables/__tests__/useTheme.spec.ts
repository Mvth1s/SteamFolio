import { expect, it } from 'vitest'
import { SF_THEMES } from '../useTheme'

it.each(Object.entries(SF_THEMES))('%s : aucun chiffre inventé au démarrage', (_key, theme) => {
  expect(theme.bootLines.join('\n')).not.toMatch(/\d/)
})
