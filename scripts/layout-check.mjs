/**
 * Verifikasi layout nyata via Chrome DevTools Protocol.
 * Tanpa dependensi: Chrome headless + WebSocket bawaan Node ≥ 22.
 *
 * Ukur di 390x844: overflow horizontal dokumen & tiap section,
 * lalu simpan screenshot untuk tiap rute yang dicek.
 *
 * Pakai: node scripts/layout-check.mjs [baseUrl]
 */
import { spawn } from 'node:child_process'
import { writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.argv[2] ?? 'http://127.0.0.1:5173'
const CHROME =
  process.env.CHROME_PATH ??
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 9223
const WIDTH = 390
const HEIGHT = 844
const ROUTES = ['/', '/tentang', '/layanan', '/artikel', '/kontak', '/konsultasi', '/status']
const OUT = mkdtempSync(join(tmpdir(), 'roh-layout-'))

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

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

const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  `--window-size=${WIDTH},${HEIGHT}`,
  '--hide-scrollbars',
  '--no-first-run',
  '--no-default-browser-check',
  '--user-data-dir=' + join(OUT, 'profile'),
  'about:blank',
])
chrome.on('error', (e) => {
  console.error('Gagal menjalankan Chrome:', e.message)
  process.exit(1)
})

const version = await fetchJson(`http://127.0.0.1:${PORT}/json/version`)
const ws = new WebSocket(version.webSocketDebuggerUrl)
await new Promise((res, rej) => {
  ws.onopen = res
  ws.onerror = rej
})

let seq = 0
const pending = new Map()
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id)
    pending.delete(msg.id)
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result)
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
await S('Emulation.setDeviceMetricsOverride', {
  width: WIDTH,
  height: HEIGHT,
  deviceScaleFactor: 1,
  mobile: true,
})

const evaluate = async (expression) => {
  const r = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text)
  return r.result.value
}

let failed = 0
for (const route of ROUTES) {
  await S('Page.navigate', { url: BASE + route })
  await sleep(1800)
  const data = await evaluate(`(() => {
    const de = document.documentElement
    const vw = de.clientWidth
    const offenders = []
    for (const el of document.querySelectorAll('body *')) {
      const r = el.getBoundingClientRect()
      if (r.width === 0 || r.height === 0) continue
      const st = getComputedStyle(el)
      if (st.position === 'fixed' || st.visibility === 'hidden' || st.display === 'none') continue
      if (r.right > vw + 1 || r.left < -1) {
        offenders.push((el.className && typeof el.className === 'string' ? el.className.split(' ')[0] : el.tagName) + '@' + Math.round(r.left) + '..' + Math.round(r.right))
      }
    }
    return {
      vw,
      docScrollW: de.scrollWidth,
      bodyScrollW: document.body.scrollWidth,
      overflowX: de.scrollWidth > vw,
      offenders: offenders.slice(0, 8),
      offendersTotal: offenders.length,
    }
  })()`)

  const ok = !data.overflowX
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${route}  vw=${data.vw} doc=${data.docScrollW} body=${data.bodyScrollW}`)
  if (data.offendersTotal) {
    console.log(`      elemen melewati viewport (${data.offendersTotal}): ${data.offenders.join(', ')}`)
  }

  const shot = await S('Page.captureScreenshot', { format: 'png' })
  const file = join(OUT, `${route === '/' ? 'home' : route.replace(/\//g, '_')}.png`)
  writeFileSync(file, Buffer.from(shot.data, 'base64'))
  console.log(`      screenshot: ${file}`)
}

console.log(failed === 0 ? '\nLayout 390x844: tanpa overflow horizontal.' : `\n${failed} rute overflow.`)
ws.close()
chrome.kill()
process.exit(failed === 0 ? 0 : 1)
