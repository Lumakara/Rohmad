/**
 * Uji impor modul langsung di browser untuk menemukan error runtime.
 * Pakai: node scripts/import-check.mjs [baseUrl] [module...]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.argv[2] ?? 'http://127.0.0.1:1234'
const MODULES = process.argv.slice(3).length
  ? process.argv.slice(3)
  : ['/src/pages/public/Services.tsx', '/src/pages/public/Articles.tsx']
const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 9232
const OUT = mkdtempSync(join(tmpdir(), 'roh-imp-'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function fetchJson(url, retries = 60) {
  for (let i = 0; i < retries; i++) {
    try {
      const r = await fetch(url)
      if (r.ok) return await r.json()
    } catch {
      /* belum siap */
    }
    await sleep(250)
  }
  throw new Error(`DevTools tidak siap: ${url}`)
}

const chrome = spawn(
  CHROME,
  ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}`, '--no-first-run', '--disable-gpu', 'about:blank'],
  { stdio: 'ignore' },
)

let ws
let msgId = 0
const pending = new Map()
function send(method, params = {}, sessionId) {
  const id = ++msgId
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params, sessionId }))
  })
}

try {
  const version = await fetchJson(`http://127.0.0.1:${PORT}/json/version`)
  ws = new WebSocket(version.webSocketDebuggerUrl)
  await new Promise((res, rej) => {
    ws.onopen = res
    ws.onerror = rej
  })
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data)
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id)
      pending.delete(msg.id)
      if (msg.error) reject(new Error(msg.error.message))
      else resolve(msg.result)
    }
  }

  const { targetId } = await send('Target.createTarget', { url: BASE })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  await send('Runtime.enable', {}, sessionId)
  await sleep(2500)

  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId)
    if (r.exceptionDetails) return { error: r.exceptionDetails.exception?.description ?? r.exceptionDetails.text }
    return r.result.value
  }

  for (const mod of MODULES) {
    const out = await evaluate(
      `import(${JSON.stringify(mod)}).then(m => ({ ok: true, exports: Object.keys(m).slice(0, 8) })).catch(e => ({ ok: false, error: String(e && e.message || e) }))`,
    )
    console.log(`\n${mod}: ${JSON.stringify(out, null, 2)}`)
  }
} catch (err) {
  console.error('ERROR:', err.message)
} finally {
  try {
    ws?.close()
  } catch {
    /* abaikan */
  }
  chrome.kill()
}
