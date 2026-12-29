// Cek sintaks cepat tanpa tsc (tsc hang di Node 26 di mesin ini).
import { transformSync } from 'esbuild'
import { readFileSync, existsSync } from 'node:fs'

const files = process.argv.slice(2)
let bad = 0
for (const f of files) {
  if (!existsSync(f)) { console.log('MISSING', f); bad++; continue }
  const loader = f.endsWith('.tsx') ? 'tsx' : f.endsWith('.ts') ? 'ts' : 'js'
  try {
    transformSync(readFileSync(f, 'utf8'), { loader, jsx: 'automatic' })
    console.log('OK', f)
  } catch (e) {
    console.log('FAIL', f, String(e.message).split('\n')[0]); bad++
  }
}
process.exit(bad ? 1 : 0)
