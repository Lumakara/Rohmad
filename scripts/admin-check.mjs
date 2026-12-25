/**
 * Cek rute admin tunggal /admin + section via CDP.
 * Pakai: node scripts/admin-check.mjs [baseUrl]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.argv[2] ?? 'http://127.0.0.1:1234'
const CHROME = process.env.CHROME_PATH ?? 'C:\\\\Program Files\\\\Google\\\\Chrome\\\\Application\\\\chrome.exe'
const PORT = 9227
const WIDTH = 1280
const HEIGHT = 900
const OUT = mkdtempSync(join(tmpdir(), 'roh-admin-'))

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function fetchJson(url, retries = 80) {
  for (let i = 0; i < retries; i++) {
    try {
      const r = await fetch(url)
      if (r.ok) return await r.json()
    } catch { /* belum siap */ }
    await sleep(250)
  }
  throw new Error(`Chrome DevTools tidak siap: ${url}`)
}

const chrome = spawn(
  CHROME,
  [
    '--headless=new',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${OUT}`,
    `--window-size=${WIDTH},${HEIGHT}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    'about:blank',
  ],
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

const results = []
const check = (name, pass, detail) => {
  results.push({ name, pass, detail })
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name} — ${detail}`)
}

try {
  const version = await fetchJson(`http://127.0.0.1:${PORT}/json/version`)
  ws = new WebSocket(version.webSocketDebuggerUrl)
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej })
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
  await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false }, sessionId)

  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId)
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception?.description ?? ''))
    return r.result.value
  }

  const goto = async (path, readySel = '.admin-shell', awaitSel = null) => {
    await send('Page.navigate', { url: BASE + path }, sessionId)
    for (let i = 0; i < 120; i++) {
      await sleep(250)
      const ok = await evaluate(`document.readyState === 'complete' && Boolean(document.querySelector(${JSON.stringify(readySel)}))`)
      if (ok) break
    }
    await sleep(700)
    if (awaitSel) {
      for (let i = 0; i < 60; i++) {
        await sleep(250)
        const has = await evaluate(`Boolean(document.querySelector(${JSON.stringify(awaitSel)}))`)
        if (has) break
      }
    }
  }

  /* Login QA dulu: /admin digerbangi Supabase Auth. */
  await send('Page.navigate', { url: BASE + '/admin' }, sessionId)
  for (let i = 0; i < 120; i++) {
    await sleep(250)
    const ok = await evaluate(`Boolean(document.querySelector('.admin-auth-card') || document.querySelector('.admin-shell'))`)
    if (ok) break
  }
  await sleep(600)
  const loginOk = await evaluate(`(async () => {
    const email = document.querySelector('input[type="email"]')
    const pass = document.querySelector('input[type="password"]')
    if (!email || !pass) return { ok: false, why: 'form login tidak ada' }
    const setVal = (el, v) => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
      setter.call(el, v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    }
    setVal(email, ${JSON.stringify(process.env.QA_ADMIN_EMAIL ?? 'admin.qa@sapahukum.test')})
    setVal(pass, ${JSON.stringify(process.env.QA_ADMIN_PASS ?? 'QaAdmin#2026')})
    document.querySelector('.admin-auth-card button[type="submit"]').click()
    for (let i = 0; i < 60; i++) {
      await new Promise((r) => setTimeout(r, 250))
      if (document.querySelector('.admin-shell')) return { ok: true }
      const err = document.querySelector('.admin-auth-error')
      if (err) return { ok: false, why: err.textContent.trim() }
    }
    return { ok: false, why: 'timeout tunggu .admin-shell' }
  })()`)
  check('login admin QA berhasil', loginOk.ok === true, JSON.stringify(loginOk))
  if (!loginOk.ok) throw new Error(`Login gagal: ${loginOk.why}`)

  /* Sesi Supabase tersimpan → navigasi berikutnya langsung ke layout. */

  /* --- /admin (dashboard default) --- */
  await goto('/admin')
  const adminRoot = await evaluate(`(() => {
    const h1 = document.querySelector('h1')
    const pill = document.querySelector('.admin-role-pill')
    const live = document.querySelector('.admin-live-pill')
    const shell = document.querySelector('.admin-shell')
    return {
      shell: Boolean(shell),
      h1: h1 ? h1.textContent.trim() : null,
      rolePill: pill ? pill.textContent.trim() : null,
      liveBadge: live ? live.textContent.trim() : null,
      pathname: location.pathname,
      search: location.search,
    }
  })()`)
  check('/admin shell admin-theme', adminRoot.shell === true, `shell=${adminRoot.shell}`)
  check('/admin dashboard render', adminRoot.h1 === 'Ringkasan operasional', `h1=${adminRoot.h1}`)
  check('/admin role pill', Boolean(adminRoot.rolePill), `pill=${adminRoot.rolePill}`)
  check('/admin live badge', adminRoot.liveBadge === 'Live', `live=${adminRoot.liveBadge}`)
  check('/admin pathname', adminRoot.pathname === '/admin', `path=${adminRoot.pathname}`)

  /* --- /admin?s=monitoring (realtime DB) --- */
  await goto('/admin?s=monitoring', '.admin-shell', 'h1')
  const mon = await evaluate(`(() => {
    const h1 = document.querySelector('h1')
    const badge = document.querySelector('.realtime-badge')
    const dot = document.querySelector('.conn-dot')
    return {
      h1: h1 ? h1.textContent.trim() : null,
      badge: badge ? badge.textContent.trim() : null,
      dot: dot ? dot.textContent.trim() : null,
      search: location.search,
    }
  })()`)
  check('/admin?s=monitoring render', mon.h1 === 'Monitoring', `h1=${mon.h1}`)
  check('/admin?s=monitoring realtime badge', Boolean(mon.badge), `badge=${mon.badge}`)
  check('/admin?s=monitoring search', mon.search === '?s=monitoring', `search=${mon.search}`)

  /* --- URL lama /admin/perkara dialihkan --- */
  await goto('/admin/perkara', '.admin-shell', 'h1')
  const lama = await evaluate(`({ pathname: location.pathname, search: location.search, h1: (document.querySelector('h1')?.textContent ?? null) })`)
  check('/admin/perkara berfungsi tanpa rute tertunda', Boolean(lama.h1), `h1=${lama.h1}`)
  check('/admin/perkara section perkara', lama.h1 === 'Perkara & layanan', `h1=${lama.h1}`)

  const failed = results.filter((r) => !r.pass)
  console.log(`\n${results.length - failed.length}/${results.length} lulus`)
  process.exitCode = failed.length ? 1 : 0
} catch (err) {
  console.error('ERROR:', err.message)
  process.exitCode = 2
} finally {
  try { ws?.close() } catch { /* abaikan */ }
  chrome.kill()
}
