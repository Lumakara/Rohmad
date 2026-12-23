/**
 * Probe cepat: muat satu rute di Chrome headless, laporkan error console/JS
 * dan apakah selektor kunci ada. Bisa juga mengklik satu selektor dulu lalu
 * memeriksa selektor lain (setelah drawer/elemen dinamis muncul).
 *
 * Pakai: node scripts/probe.mjs <url> <selector1> [selector2 ...]
 *        PROBE_CLICK=.nav-toggle node scripts/probe.mjs <url> '.theme-toggle'
 */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const URL_ = process.argv[2] ?? 'http://127.0.0.1:5173/'
const SELECTORS = process.argv.slice(3)
const CLICK = process.env.PROBE_CLICK ?? ''
const WAIT_MS = Number(process.env.PROBE_WAIT_MS ?? 4500)
const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 9229
const OUT = mkdtempSync(join(tmpdir(), 'roh-probe-'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  '--window-size=1280,720',
  '--no-first-run',
  '--no-default-browser-check',
  '--user-data-dir=' + join(OUT, 'profile'),
  'about:blank',
])
chrome.on('error', (e) => {
  console.error('Gagal menjalankan Chrome:', e.message)
  process.exit(1)
})

async function fetchJson(url, retries = 40) {
  for (let i = 0; i < retries; i++) {
    try {
      const r = await fetch(url)
      if (r.ok) return await r.json()
    } catch {
      /* belum siap */
    }
    await sleep(250)
  }
  throw new Error(`Chrome DevTools tidak siap: ${url}`)
}

const version = await fetchJson(`http://127.0.0.1:${PORT}/json/version`)
const ws = new WebSocket(version.webSocketDebuggerUrl)
await new Promise((res, rej) => {
  ws.onopen = res
  ws.onerror = rej
})

let seq = 0
const pending = new Map()
const events = []
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id)
    pending.delete(msg.id)
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result)
  } else if (msg.method) {
    events.push(msg)
  }
}
const send = (method, params = {}, sessionId) =>
  new Promise((resolve, reject) => {
    const id = ++seq
    pending.set(id, { resolve, reject })
    ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }))
  })

const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
const S = (method, params) => send(method, params, sessionId)

await S('Page.enable')
await S('Runtime.enable')
await S('Log.enable')
await S('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false })
await S('Page.navigate', { url: URL_ })
await sleep(WAIT_MS)

const evaluate = async (expression) => {
  const r = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text)
  return r.result.value
}

if (CLICK) {
  const clicked = await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(CLICK)}); if (!el) return false; el.click(); return true })()`)
  console.log(`click ${CLICK}: ${clicked}`)
  await sleep(600)
}

const r = await evaluate(`(() => {
    const out = {}
    for (const sel of ${JSON.stringify(SELECTORS)}) out[sel] = !!document.querySelector(sel)
    out.__bodyLen = document.body.innerHTML.length
    return out
  })()`)
console.log('selectors:', JSON.stringify(r))

const problems = []
for (const ev of events) {
  if (ev.method === 'Runtime.exceptionThrown') {
    problems.push('EXCEPTION: ' + (ev.params.exceptionDetails?.exception?.description ?? ev.params.exceptionDetails?.text))
  }
  if (ev.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(ev.params.type)) {
    problems.push(`console.${ev.params.type}: ` + ev.params.args.map((a) => a.value ?? a.description ?? '').join(' '))
  }
  if (ev.method === 'Log.entryAdded' && ev.params.entry.level === 'error') {
    problems.push('LOG: ' + ev.params.entry.text + ' ' + (ev.params.entry.url ?? ''))
  }
}
console.log(problems.length ? problems.slice(0, 12).join('\n') : 'tanpa error console')

ws.close()
chrome.kill()
