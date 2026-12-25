/**
 * Dump DOM /admin setelah login demo untuk diagnosa.
 * Pakai: node scripts/admin-dump.mjs [baseUrl] [path]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.argv[2] ?? 'http://127.0.0.1:1234'
const PATH_ = process.argv[3] ?? '/admin'
const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 9228
const OUT = mkdtempSync(join(tmpdir(), 'roh-dump-'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function fetchJson(url) {
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(url); if (r.ok) return await r.json() } catch { /* retry */ }
    await sleep(250)
  }
  throw new Error('devtools not ready')
}

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}`,
  '--window-size=1280,900', '--no-first-run', '--no-default-browser-check', '--disable-gpu', 'about:blank'], { stdio: 'ignore' })

let ws, msgId = 0
const pending = new Map()
const send = (method, params = {}, sessionId) => {
  const id = ++msgId
  return new Promise((resolve, reject) => { pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params, sessionId })) })
}

try {
  const v = await fetchJson(`http://127.0.0.1:${PORT}/json/version`)
  ws = new WebSocket(v.webSocketDebuggerUrl)
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej })
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data)
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id); pending.delete(m.id)
      m.error ? reject(new Error(m.error.message)) : resolve(m.result)
    }
  }
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  await send('Page.enable', {}, sessionId)
  await send('Runtime.enable', {}, sessionId)
  const logs = []
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(ev.data)
    if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text))
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push('ERR ' + m.params.args.map((a) => a.value ?? a.description).join(' '))
  })
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId)
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
    return r.result.value
  }
  await send('Page.navigate', { url: BASE + PATH_ }, sessionId)
  for (let i = 0; i < 120; i++) {
    await sleep(250)
    if (await evaluate(`document.readyState === 'complete' && Boolean(document.querySelector('#root > *'))`)) break
  }
  await sleep(1200)
  /* Login QA bila gerbang muncul, lalu dump ulang. */
  const loggedIn = await evaluate(`(async () => {
    const email = document.querySelector('input[type="email"]')
    const pass = document.querySelector('input[type="password"]')
    if (!email || !pass) return { skipped: true }
    const setVal = (el, v) => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
      setter.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true }))
    }
    setVal(email, 'admin.qa@sapahukum.test')
    setVal(pass, 'QaAdmin#2026')
    document.querySelector('.admin-auth-card button[type="submit"]').click()
    await new Promise((r) => setTimeout(r, 4000))
    return { skipped: false, shell: Boolean(document.querySelector('.admin-shell')), err: document.querySelector('.admin-auth-error')?.textContent?.trim() ?? null }
  })()`)
  console.log('=== LOGIN ===', JSON.stringify(loggedIn))
  console.log('=== DOM ===')
  console.log(await evaluate(`document.body.innerHTML.replace(/\\s+/g,' ').slice(0, 1800)`))
  console.log('=== H1 ===', await evaluate(`[...document.querySelectorAll('h1,h2')].map(e=>e.tagName+':'+e.textContent.trim()).join(' | ')`))
  console.log('=== LOGS ===', logs.join('\n'))
} catch (e) {
  console.error('ERROR:', e.message)
} finally {
  try { ws?.close() } catch { /* abaikan */ }
  chrome.kill()
}
