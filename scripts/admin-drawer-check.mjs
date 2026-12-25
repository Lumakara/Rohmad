/**
 * Verifikasi hamburger menu admin di 390x844 via Chrome DevTools Protocol.
 * Tanpa dependensi: Chrome headless + WebSocket bawaan Node >= 22.
 *
 * Memeriksa:
 *  - tombol hamburger terlihat & benar-benar membuka drawer (bukan tertutup z-index)
 *  - Escape & klik backdrop menutup drawer
 *  - pencarian menu menyaring daftar
 *  - tidak ada overflow horizontal saat drawer terbuka
 *
 * Pakai: node scripts/admin-drawer-check.mjs [baseUrl]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.argv[2] ?? 'http://127.0.0.1:5173'
const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const WIDTH = 390
const HEIGHT = 844
const OUT = mkdtempSync(join(tmpdir(), 'roh-admin-drawer-'))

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

/* Port acak (0) + baca "DevTools listening on ws://..." dari stderr supaya
   tidak bentrok dengan Chrome lain yang mungkin sudah memakai port tetap. */
const chrome = spawn(CHROME, [
  '--headless=new',
  '--remote-debugging-port=0',
  `--window-size=${WIDTH},${HEIGHT}`,
  '--hide-scrollbars',
  '--no-first-run',
  '--no-default-browser-check',
  '--user-data-dir=' + join(OUT, 'profile'),
  'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] })
chrome.on('error', (e) => {
  console.error('Gagal menjalankan Chrome:', e.message)
  process.exit(1)
})

let devtoolsWs = null
let stderrBuf = ''
const onStderr = (d) => {
  stderrBuf += d
  const m = stderrBuf.match(/DevTools listening on (ws:\/\/[^\s]+)/)
  if (m && !devtoolsWs) devtoolsWs = m[1]
}
chrome.stderr.on('data', onStderr)
for (let i = 0; i < 60 && !devtoolsWs; i++) await sleep(250)
if (!devtoolsWs) throw new Error('Chrome DevTools tidak pernah siap: ' + stderrBuf.slice(0, 300))
const version = await fetchJson(devtoolsWs.replace(/^ws:/, 'http:').replace(/\/devtools\/browser\/.*$/, '/json/version'))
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
await S('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: true })

const evaluate = async (expression) => {
  const r = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text)
  return r.result.value
}

let failed = 0
const check = (name, cond, detail = '') => {
  if (cond) console.log(`PASS  ${name}`)
  else {
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
    failed++
  }
}

await S('Page.navigate', { url: BASE + '/p7Qk2vX9aF' })
/* Tunggu gate admin benar-benar ter-mount (SPA + modul vite bisa lambat). */
for (let i = 0; i < 60; i++) {
  if (await evaluate(`Boolean(document.querySelector('.admin-auth-card, .admin-mobile-bar'))`)) break
  await sleep(250)
}

/* Mode demo lokal: masuk tanpa kredensial sungguhan. */
const onGate = await evaluate(`Boolean(document.querySelector('.admin-auth-card'))`)
if (onGate) {
  /* Isi kredensial QA (akun disposable, password dari env atau default lokal). */
  const QA_EMAIL = process.env.QA_EMAIL || 'admin.qa@sapahukum.test'
  const QA_PASS = process.env.QA_PASS || 'QaAdmin#2026'
  await evaluate(`(() => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    const [em, pw] = document.querySelectorAll('.admin-auth-card input')
    if (em) { set.call(em, ${JSON.stringify(QA_EMAIL)}); em.dispatchEvent(new Event('input', { bubbles: true })) }
    if (pw) { set.call(pw, ${JSON.stringify(QA_PASS)}); pw.dispatchEvent(new Event('input', { bubbles: true })) }
    return true
  })()`)
  await sleep(200)
  await evaluate(`(() => {
    const btn = [...document.querySelectorAll('.admin-auth-card button')].find((b) => b.type === 'submit')
    btn?.click()
    return true
  })()`)
  for (let i = 0; i < 80; i++) {
    if (await evaluate(`Boolean(document.querySelector('.admin-mobile-bar'))`)) break
    await sleep(250)
  }
  const err = await evaluate(`document.querySelector('.admin-auth-error')?.textContent || null`)
  if (err) console.error(`      login gagal: ${err}`)
}

const shell = await evaluate(`(() => {
  const bar = document.querySelector('.admin-mobile-bar')
  const toggle = bar?.querySelector('button')
  if (!bar || !toggle) return { ok: false }
  const r = toggle.getBoundingClientRect()
  const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
  return {
    ok: true,
    barDisplay: getComputedStyle(bar).display,
    toggleVisible: r.width > 0 && r.height > 0,
    hitSelf: Boolean(top && (top === toggle || toggle.contains(top))),
    expanded: toggle.getAttribute('aria-expanded'),
  }
})()`)
check('halaman admin termuat (mobile bar ada)', shell.ok)
check('hamburger terlihat di 390x844', shell.toggleVisible === true)
check('hamburger menerima klik (tidak tertutup lapisan lain)', shell.hitSelf === true)
check('aria-expanded=false saat drawer tertutup', shell.expanded === 'false')

await evaluate(`document.querySelector('.admin-mobile-bar button')?.click()`)
await sleep(500)

const opened = await evaluate(`(() => {
  const d = document.querySelector('.admin-drawer')
  if (!d) return { open: false }
  const toggle = document.querySelector('.admin-mobile-bar button')
  const panel = d.querySelector('.admin-sidebar')
  const pr = panel?.getBoundingClientRect()
  const top = pr ? document.elementFromPoint(pr.x + Math.min(pr.width, 60) / 2, pr.y + 40) : null
  return {
    open: true,
    expanded: toggle?.getAttribute('aria-expanded'),
    role: d.getAttribute('role'),
    modal: d.getAttribute('aria-modal'),
    panelVisible: Boolean(pr && pr.width > 0 && pr.height > 0),
    panelOnTop: Boolean(top && (panel === top || panel?.contains(top))),
    navLinks: d.querySelectorAll('.admin-nav a').length,
    search: Boolean(d.querySelector('input[type="search"], .admin-drawer-search input')),
    quickActions: d.querySelectorAll('[data-drawer-action]').length,
    overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }
})()`)
check('hamburger membuka drawer', opened.open === true)
check('panel drawer benar-benar terlihat (tidak display:none)', opened.panelVisible === true)
check('panel drawer tidak tertutup backdrop/lapisan lain', opened.panelOnTop === true)
check('aria-expanded=true saat drawer terbuka', opened.expanded === 'true')
check('drawer role=dialog aria-modal=true', opened.role === 'dialog' && opened.modal === 'true')
check('drawer berisi tautan navigasi', opened.navLinks > 0, `links=${opened.navLinks}`)
check('drawer punya pencarian cepat', opened.search === true)
check('drawer punya aksi cepat', opened.quickActions >= 4, `actions=${opened.quickActions}`)
check('tidak ada overflow horizontal saat drawer terbuka', opened.overflowX === false)

const shot = await S('Page.captureScreenshot', { format: 'png' })
const file = join(OUT, 'admin-drawer-open.png')
writeFileSync(file, Buffer.from(shot.data, 'base64'))
console.log(`      screenshot: ${file}`)

/* Pencarian cepat menyaring daftar. */
const filtered = await evaluate(`(() => {
  const input = document.querySelector('.admin-drawer input[type="search"]')
  if (!input) return null
  const before = document.querySelectorAll('.admin-drawer .admin-nav a').length
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
  setter.call(input, 'monitoring')
  input.dispatchEvent(new Event('input', { bubbles: true }))
  return { before }
})()`)
await sleep(300)
const afterSearch = await evaluate(`(() => {
  const links = [...document.querySelectorAll('.admin-drawer .admin-nav a')]
  return { after: links.length, labels: links.map((a) => a.textContent.trim()) }
})()`)
check(
  'pencarian menyaring menu',
  Boolean(filtered) && afterSearch.after < filtered.before && afterSearch.after > 0,
  `before=${filtered?.before} after=${afterSearch.after} [${afterSearch.labels.join(', ')}]`,
)

/* Escape menutup. */
await evaluate(`document.querySelector('.admin-drawer input[type="search"]')?.focus()`)
await S('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
await S('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
await sleep(400)
const afterEsc = await evaluate(`(() => ({
  open: Boolean(document.querySelector('.admin-drawer')),
  focusReturned: document.activeElement ? document.activeElement.closest('.admin-mobile-bar, .admin-drawer')?.className ?? document.activeElement.tagName : 'none',
}))()`)
check('Escape menutup drawer', afterEsc.open === false)

/* Buka lagi, klik backdrop. */
await evaluate(`document.querySelector('.admin-mobile-bar button')?.click()`)
await sleep(400)
await evaluate(`document.querySelector('.admin-drawer-backdrop')?.click()`)
await sleep(400)
const afterBackdrop = await evaluate(`Boolean(document.querySelector('.admin-drawer'))`)
check('klik backdrop menutup drawer', afterBackdrop === false)

console.log(failed === 0 ? '\nHamburger admin 390x844: semua pemeriksaan lolos.' : `\n${failed} pemeriksaan gagal.`)
ws.close()
chrome.kill()
process.exit(failed === 0 ? 0 : 1)
