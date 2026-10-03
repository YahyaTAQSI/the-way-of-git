import fontBold from '@fontsource/inter/files/inter-latin-700-normal.woff?url'
import fontRegular from '@fontsource/inter/files/inter-latin-600-normal.woff?url'
import { preloadFont } from 'troika-three-text'

export const FONT = fontRegular
export const FONT_BOLD = fontBold

const CHARACTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 .,:;!?()/-_"\'#@*+=&'

for (const font of [FONT, FONT_BOLD])
  preloadFont({ font, characters: CHARACTERS }, () => undefined)
