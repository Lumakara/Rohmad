/**
 * Verifikasi Putaran 24 di Chrome headless (CDP), 390x844 dan 1280x720.
 * Tanpa dependensi: Chrome + WebSocket bawaan Node >= 22.
 *
 * Cek:
 *  - Beranda: kartu bento artikel ringkas di mobile, tanpa overflow
 *  - /status: elemen dihapus (invoice-check, alert, dark theme hasil+invoice)
 *  - /masuk: auth-demo/auth-secure/auth-admin-link dihapus, tombol Google ada
 *  - .category-tabs & .chip-row: satu baris, bisa digeser horizontal
 *  - /layanan: .svc-grid 2 kolom di 390, desktop tetap
 *  - /tentang: category-card 3D tilt (mouse), ikon, fokus datar
 *  - Panel chatbot: composer terlihat penuh di 390x844 (safe-area)
 *  - /admin: placeholder "cari..."
 *
 * Pakai: node scripts/round24-check.mjs [baseUrl]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.argv[2] ?? 'http://127.0.0.1:5173'
const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 9233
const OUT = mkdtempSync(join(tmpdir(), 'roh-r24-'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  '--window-size=1280,720',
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

const viewport = (width, height, mobile) =>
  S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile })

const waitFor = async (selector, timeout = 25000) => {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    if (await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`)) return true
    await sleep(200)
  }
  return false
}
const waitGone = async (selector, timeout = 25000) => {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    if (!(await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`))) return true
    await sleep(200)
  }
  return false
}

const openRoute = async (route, readySelector) => {
  await S('Page.navigate', { url: BASE + route })
  await sleep(400)
  await waitFor(readySelector)
  await waitGone('.intro-gate')
  await sleep(700)
}

/* Chrome menyimpan override ukuran per sesi; navigasi ulang setelah ganti
   viewport supaya media query & layout benar-benar diterapkan. */
const setViewport = async (width, height, mobile, route, readySelector) => {
  await viewport(width, height, mobile)
  await openRoute(route, readySelector)
}

const overflow = () =>
  evaluate(`({ docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth })`)

/* ------------------------ 1. Beranda: bento mobile ----------------------- */
await setViewport(390, 844, true, '/', '.article-bento')
await evaluate(`document.querySelector('.article-bento')?.scrollIntoView({ block: 'center' })`)
await sleep(700)
const bento = await evaluate(`(() => {
  const items = [...document.querySelectorAll('.bento-item')]
  const media = items.map(i => i.querySelector('.bento-media')?.getBoundingClientRect().height ?? 0)
  const cardH = items.map(i => Math.round(i.getBoundingClientRect().height))
  const cols = getComputedStyle(document.querySelector('.article-bento')).gridTemplateColumns.split(' ').length
  return { count: items.length, cols, media: media.map(Math.round), maxMedia: Math.max(...media), cardH }
})()`)
check('Beranda 390: bento 1 kolom', bento.cols === 1, String(bento.cols))
check('Beranda 390: gambar bento dibatasi (<= 180px)', bento.maxMedia > 0 && bento.maxMedia <= 180, JSON.stringify(bento.media))
check('Beranda 390: kartu bento ringkas (<= 360px)', bento.cardH.every((h) => h <= 360), JSON.stringify(bento.cardH))
const homeOv = await overflow()
check('Beranda 390: tanpa overflow horizontal', homeOv.docW <= homeOv.clientW, `${homeOv.docW} > ${homeOv.clientW}`)

/* ------------------------- 2. /status dark theme ------------------------ */
await openRoute('/status', '#status-code')
const statusClean = await evaluate(`(() => ({
  invoiceCheck: !!document.querySelector('.status-form.invoice-check'),
  warningAlert: !!document.querySelector('.status-result .alert-warning, .status-form-card .alert-warning'),
  helper: !!document.querySelector('#status-code'),
}))()`)
check('/status: form invoice-check dihapus', !statusClean.invoiceCheck)
check('/status: alert warning dihapus', !statusClean.warningAlert)
await evaluate(`(() => {
  const input = document.querySelector('#status-code')
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
  setter.call(input, 'SH-0001')
  input.dispatchEvent(new Event('input', { bubbles: true }))
  document.querySelector('.status-form button[type=submit]').click()
})()`)
await waitFor('.matter-invoices', 15000)
await sleep(900)
const statusDark = await evaluate(`(async () => {
  document.documentElement.dataset.theme = 'dark'
  for (let i = 0; i < 60; i++) {
    const s = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim()
    if (s.startsWith('#') && parseInt(s.slice(1, 3), 16) < 0x60) break
    await new Promise(r => setTimeout(r, 50))
  }
  await new Promise(r => setTimeout(r, 500))
  const lum = (c) => { const m = (c.match(/[0-9.]+/g) ?? []).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * (m[0] ?? 0) + 0.7152 * (m[1] ?? 0) + 0.0722 * (m[2] ?? 0) }
  /* Latar efektif: komposit rgba bertumpuk sampai warna solid pertama. */
  const bgOf = (el) => {
    const layers = []
    let n = el
    while (n) {
      const b = getComputedStyle(n).backgroundColor
      const m = b.match(/[0-9.]+/g)
      if (m) {
        const a = m.length > 3 ? Number(m[3]) : 1
        if (a > 0) { layers.push({ rgb: m.slice(0, 3).map(Number), a }); if (a >= 1) break }
      }
      n = n.parentElement
    }
    const base = layers.length ? layers[layers.length - 1].rgb : [255, 255, 255]
    let out = base.slice()
    for (let i = layers.length - 2; i >= 0; i--) {
      const { rgb, a } = layers[i]
      out = out.map((v, k) => v * (1 - a) + rgb[k] * a)
    }
    return 'rgb(' + out.map(Math.round).join(',') + ')'
  }
  const ratio = (el) => { if (!el) return 0; const a = lum(getComputedStyle(el).color), b = lum(bgOf(el)); const [hi, lo] = a > b ? [a, b] : [b, a]; return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100 }
  const h3 = document.querySelector('.status-result .matter-head h3')
  const summary = document.querySelector('.status-result .matter-summary')
  const invRow = document.querySelector('.matter-invoices li')
  const invBadge = document.querySelector('.matter-invoices .badge')
  const res = {
    theme: document.documentElement.dataset.theme,
    h3: ratio(h3), summary: ratio(summary), invRow: ratio(invRow), invBadge: ratio(invBadge),
    invBg: invRow ? getComputedStyle(invRow).backgroundColor : null,
    hasInvoice: !!invRow,
  }
  document.documentElement.dataset.theme = 'light'
  return res
})()`)
check('/status dark: invoice terpadu tetap tampil', statusDark.hasInvoice, JSON.stringify(statusDark))
check('/status dark: judul perkara >= 4.5', statusDark.h3 >= 4.5, String(statusDark.h3))
check('/status dark: ringkasan >= 4.5', statusDark.summary >= 4.5, String(statusDark.summary))
check('/status dark: baris invoice >= 4.5', statusDark.invRow >= 4.5, String(statusDark.invRow))
check('/status dark: badge invoice >= 4.5', statusDark.invBadge >= 4.5, String(statusDark.invBadge))
const statusOv = await overflow()
check('/status 390: tanpa overflow horizontal', statusOv.docW <= statusOv.clientW, `${statusOv.docW} > ${statusOv.clientW}`)

/* ------------------------------- 3. /masuk ------------------------------ */
await openRoute('/masuk', '.auth-card')
const login = await evaluate(`(() => ({
  demo: !!document.querySelector('.auth-demo'),
  secure: !!document.querySelector('.auth-secure'),
  adminLink: !!document.querySelector('.auth-admin-link'),
  google: !!document.querySelector('.auth-google'),
  email: !!document.querySelector('#l-email'),
  password: !!document.querySelector('#l-password'),
  submit: !!document.querySelector('.auth-submit'),
}))()`)
check('/masuk: auth-demo dihapus', !login.demo)
check('/masuk: auth-secure dihapus', !login.secure)
check('/masuk: auth-admin-link dihapus', !login.adminLink)
check('/masuk: email/password + submit tetap ada', login.email && login.password && login.submit, JSON.stringify(login))
check('/masuk: tombol Google tersedia', login.google)
const loginOv = await overflow()
check('/masuk 390: tanpa overflow horizontal', loginOv.docW <= loginOv.clientW, `${loginOv.docW} > ${loginOv.clientW}`)

/* ------------------------- 4. Swipe tabs & chips ------------------------ */
await setViewport(390, 844, true, '/tentang', '.category-tabs')
const tabs = await evaluate(`(() => {
  const el = document.querySelector('.category-tabs')
  const cs = getComputedStyle(el)
  const before = el.scrollLeft
  el.scrollLeft = 120
  return {
    overflowX: cs.overflowX, flexWrap: cs.flexWrap, touchAction: cs.touchAction,
    scrollable: el.scrollWidth > el.clientWidth, moved: el.scrollLeft > before,
    snap: cs.scrollSnapType, docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
  }
})()`)
check('.category-tabs: overflow-x auto', tabs.overflowX === 'auto', tabs.overflowX)
check('.category-tabs: tanpa wrap', tabs.flexWrap === 'nowrap', tabs.flexWrap)
check('.category-tabs: touch-action pan-x', /pan-x/.test(tabs.touchAction), tabs.touchAction)
check('.category-tabs: bisa digeser horizontal', tabs.scrollable && tabs.moved, JSON.stringify(tabs))
check('.category-tabs: 390 tanpa overflow dokumen', tabs.docW <= tabs.clientW, `${tabs.docW} > ${tabs.clientW}`)

await openRoute('/admin', '.admin-shell, .admin-auth-card')
const adminNeedsLogin = await evaluate(`!!document.querySelector('.admin-auth-card')`)
if (adminNeedsLogin) {
  /* Ketik lewat CDP (Input.insertText) = event input asli yang diterima React. */
  await evaluate(`document.querySelector('.admin-auth-card input[type=email]')?.focus()`)
  await S('Input.insertText', { text: process.env.QA_ADMIN_EMAIL ?? '' })
  await evaluate(`document.querySelector('.admin-auth-card input[type=password]')?.focus()`)
  await S('Input.insertText', { text: process.env.QA_ADMIN_PASSWORD ?? '' })
  await evaluate(`document.querySelector('.admin-auth-card button[type=submit]')?.click()`)
  await sleep(3500)
  console.log('admin login:', await evaluate(`!!document.querySelector('.admin-shell')`))
}
/* Halaman dengan .chip-row (jadwal) untuk uji swipe nyata di area admin. */
await openRoute('/admin/jadwal', '.chip-row, .admin-auth-card')
const chips = await evaluate(`(() => {
  const el = document.querySelector('.chip-row')
  if (!el) return { none: true }
  const cs = getComputedStyle(el)
  const before = el.scrollLeft
  el.scrollLeft = 80
  return { overflowX: cs.overflowX, flexWrap: cs.flexWrap, scrollable: el.scrollWidth > el.clientWidth, moved: el.scrollLeft > before }
})()`)
if (chips.none) {
  console.log('SKIP  .chip-row: butuh sesi admin (RLS) — diverifikasi di /tentang untuk pola yang sama')
} else {
  check('.chip-row: overflow-x auto & tanpa wrap', chips.overflowX === 'auto' && chips.flexWrap === 'nowrap', JSON.stringify(chips))
  check('.chip-row: bisa digeser horizontal', chips.scrollable && chips.moved, JSON.stringify(chips))
}

/* ------------------------ 5. /layanan svc 2 kolom ----------------------- */
await openRoute('/layanan', '.svc-card')
const svcMobile = await evaluate(`(() => {
  const grid = document.querySelector('.svc-grid')
  const card = document.querySelector('.svc-card-photo')
  const cs = getComputedStyle(grid)
  const cardCs = getComputedStyle(card)
  return {
    cols: cs.gridTemplateColumns.split(' ').length,
    gap: cs.gap,
    cardW: Math.round(card.getBoundingClientRect().width),
    display: cardCs.display,
    docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
  }
})()`)
check('/layanan 390: .svc-grid 2 kolom', svcMobile.cols === 2, JSON.stringify(svcMobile))
check('/layanan 390: kartu ringkas (<= 190px)', svcMobile.cardW > 0 && svcMobile.cardW <= 190, String(svcMobile.cardW))
check('/layanan 390: tanpa overflow', svcMobile.docW <= svcMobile.clientW, `${svcMobile.docW} > ${svcMobile.clientW}`)

await viewport(1280, 720, false)
await openRoute('/layanan', '.svc-card')
const svcDesktop = await evaluate(`(() => {
  const grid = document.querySelector('.svc-grid')
  const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length
  return { cols, docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }
})()`)
check('/layanan 1280: desktop tetap multi-kolom (> 2)', svcDesktop.cols > 2, JSON.stringify(svcDesktop))
check('/layanan 1280: tanpa overflow', svcDesktop.docW <= svcDesktop.clientW + 1, `${svcDesktop.docW} > ${svcDesktop.clientW}`)

/* --------------------- 6. /tentang category 3D + ikon ------------------- */
await setViewport(390, 844, true, '/tentang', '.category-card')
const cat = await evaluate(`(async () => {
  const card = document.querySelector('.category-card')
  const r = card.getBoundingClientRect()
  const fire = (type, x, y) => card.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true }))
  fire('pointermove', r.left + r.width * 0.9, r.top + r.height * 0.1)
  await new Promise(res => setTimeout(res, 80))
  const ry = card.style.getPropertyValue('--cat-ry')
  const transform = getComputedStyle(card).transform
  card.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, relatedTarget: document.body }))
  await new Promise(res => setTimeout(res, 80))
  const reset = card.style.getPropertyValue('--cat-ry')
  card.focus()
  await new Promise(res => setTimeout(res, 80))
  return {
    ry, transform, reset,
    hasIcon: !!card.querySelector('.category-card-head h3 svg'),
    iconBox: !!document.querySelector('.workflow-icon svg'),
    focusRy: card.style.getPropertyValue('--cat-ry'),
    hasCinema: document.querySelectorAll('.about-cinema').length,
    docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
  }
})()`)
check('/tentang: kartu kategori 3D tilt (mouse)', Math.abs(parseFloat(cat.ry)) > 1 && cat.transform.includes('matrix3d'), JSON.stringify({ ry: cat.ry, t: cat.transform.slice(0, 40) }))
check('/tentang: tilt reset saat pointer keluar', parseFloat(cat.reset || '0') === 0, cat.reset)
check('/tentang: ikon pada kartu kategori', cat.hasIcon)
check('/tentang: ikon pada langkah alur kerja', cat.iconBox)
check('/tentang: section sinematik aktif (>= 3)', cat.hasCinema >= 3, String(cat.hasCinema))
check('/tentang: tanpa overflow', cat.docW <= cat.clientW, `${cat.docW} > ${cat.clientW}`)

/* ------------------------ 7. Panel chatbot composer --------------------- */
const ai = await evaluate(`(async () => {
  const btn = document.querySelector('.ai-launcher-btn')
  btn?.click()
  await new Promise(res => setTimeout(res, 900))
  const panel = document.querySelector('.ai-panel')
  const composer = document.querySelector('.ai-composer')
  const thread = document.querySelector('.ai-thread')
  const input = document.querySelector('#ai-input')
  const pr = panel?.getBoundingClientRect(), cr = composer?.getBoundingClientRect()
  const res = {
    open: !!panel,
    composerVisible: !!cr && cr.bottom <= window.innerHeight + 1 && cr.top >= 0 && cr.height > 0,
    composerInsidePanel: !!(pr && cr && cr.bottom <= pr.bottom + 1),
    threadScrollable: thread ? getComputedStyle(thread).overflowY === 'auto' : false,
    inputVisible: !!input && input.getBoundingClientRect().height > 0,
    panelBottom: pr ? Math.round(pr.bottom) : null,
    vh: window.innerHeight,
    docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
  }
  document.querySelector('.ai-panel-icon')?.click()
  return res
})()`)
check('Chatbot 390: panel terbuka', ai.open, JSON.stringify(ai))
check('Chatbot 390: composer terlihat penuh di viewport', ai.composerVisible && ai.composerInsidePanel, JSON.stringify({ c: ai.composerVisible, inside: ai.composerInsidePanel, bottom: ai.panelBottom, vh: ai.vh }))
check('Chatbot 390: input bisa dipakai', ai.inputVisible)
check('Chatbot 390: thread scroll sendiri', ai.threadScrollable)
check('Chatbot 390: tanpa overflow horizontal', ai.docW <= ai.clientW, `${ai.docW} > ${ai.clientW}`)

/* ----------------------------- 8. /admin cari --------------------------- */
await openRoute('/admin', '.admin-shell, .admin-auth-card')
const admin = await evaluate(`(() => {
  const ph = document.querySelector('.admin-search-placeholder')
  return { text: ph?.textContent?.trim() ?? null, shell: !!document.querySelector('.admin-shell'), auth: !!document.querySelector('.admin-auth-card') }
})()`)
check('/admin: placeholder header "cari..."', admin.text === 'cari...', JSON.stringify(admin))

console.log(failed === 0 ? '\nPutaran 24: semua pemeriksaan lulus.' : `\n${failed} pemeriksaan gagal.`)
ws.close()
chrome.kill()
process.exit(failed === 0 ? 0 : 1)
