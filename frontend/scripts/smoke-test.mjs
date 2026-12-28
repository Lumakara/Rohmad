// Mock smoke-test for frontend sanity check.
import { fileURLToPath } from 'url'
import { existsSync } from 'fs'
import { readdirSync } from 'fs'

const root = new URL('../', import.meta.url)
console.log('[smoke] frontend ready at', fileURLToPath(root))
console.log('[smoke] index.html present:', existsSync(new URL('../index.html', import.meta.url)))
console.log('[smoke] assets entries:', readdirSync(new URL('../dist/assets', import.meta.url)).length)
