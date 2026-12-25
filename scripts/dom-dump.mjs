/**
 * Diagnostik: apa yang sebenarnya dirender /layanan & /artikel.
 * Pakai: node scripts/dom-dump.mjs [baseUrl]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.argv[2] ?? 'http://127.0.0.1:1234'
const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 9228
const OUT = mkdtempSync(join(tmpdir(), 'roh-dump-'))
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
  await send('Runtime.enable', {}, sessionId)
  await send('Log.enable', {}, sessionId)

  const logs = []
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data)
    if (msg.method === 'Runtime.consoleAPICalled') {
      logs.push(`[${msg.params.type}] ` + msg.params.args.map((a) => a.value ?? a.description ?? a.type).join(' '))
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      logs.push('[EXCEPTION] ' + (msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text))
    }
    if (msg.method === 'Log.entryAdded') {
      logs.push(`[log:${msg.params.entry.level}] ${msg.params.entry.text}`)
    }
  })

  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId)
    if (r.exceptionDetails) return { __error: r.exceptionDetails.exception?.description ?? r.exceptionDetails.text }
    return r.result.value
  }

  for (const path of ['/layanan', '/artikel']) {
    logs.length = 0
    await send('Page.navigate', { url: BASE + path }, sessionId)
    await sleep(3500)
    const info = await evaluate(`({
      path: location.pathname,
      title: document.title,
      rootHtmlLen: (document.getElementById('root')?.innerHTML ?? '').length,
      bodyText: document.body.innerText.slice(0, 300),
      classes: [...new Set([...document.querySelectorAll('section,div')].flatMap(e => [...e.classList]).filter(c => c.includes('catalog') || c.includes('hero') || c.includes('rail')))],
      h1: document.querySelector('h1')?.innerText ?? null,
    })`)
    console.log(`\n===== ${path} =====`)
    console.log(JSON.stringify(info, null, 2))
    console.log('--- console ---')
    console.log(logs.slice(0, 20).join('\n') || '(kosong)')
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
