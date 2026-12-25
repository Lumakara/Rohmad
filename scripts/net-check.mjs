/**
 * Tangkap request gagal (4xx/5xx) di dev server.
 * Pakai: node scripts/net-check.mjs [baseUrl] [path...]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.argv[2] ?? 'http://127.0.0.1:1234'
const PATHS = process.argv.slice(3).length ? process.argv.slice(3) : ['/layanan', '/artikel']
const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 9230
const OUT = mkdtempSync(join(tmpdir(), 'roh-net-'))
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
  ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${OUT}`, '--window-size=1280,900', '--no-first-run', '--disable-gpu', 'about:blank'],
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

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  await send('Page.enable', {}, sessionId)
  await send('Network.enable', {}, sessionId)
  await send('Runtime.enable', {}, sessionId)

  let bad = []
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data)
    if (msg.sessionId !== sessionId) return
    if (msg.method === 'Network.responseReceived') {
      const { status, url } = msg.params.response
      if (status >= 400) bad.push(`${status} ${url}`)
    }
    if (msg.method === 'Network.loadingFailed') {
      bad.push(`FAILED ${msg.params.errorText} ${msg.params.type}`)
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      bad.push('EXCEPTION ' + (msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text))
    }
  })

  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId)
    if (r.exceptionDetails) return { __error: r.exceptionDetails.exception?.description ?? r.exceptionDetails.text }
    return r.result.value
  }

  for (const path of PATHS) {
    bad = []
    await send('Page.navigate', { url: BASE + path }, sessionId)
    /* Tunggu React benar-benar mount: warmup Vite bisa 10–20s pada cold start. */
    for (let i = 0; i < 160; i++) {
      await sleep(250)
      const len = await evaluate(`(document.getElementById('root')?.innerHTML ?? '').length`)
      if (typeof len === 'number' && len > 200) break
    }
    await sleep(800)
    const state = await evaluate(`({
      rootLen: (document.getElementById('root')?.innerHTML ?? '').length,
      text: document.body.innerText.replace(/\\s+/g, ' ').slice(0, 160),
      catalog: !!document.querySelector('.catalog-toolbar'),
      hero: !!document.querySelector('.public-hero'),
    })`)
    console.log(`\n===== ${path} =====`)
    console.log(JSON.stringify(state))
    console.log(bad.length ? bad.slice(0, 15).join('\n') : '(tidak ada request gagal)')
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
