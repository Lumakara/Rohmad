/**
 * Pemeriksaan numerik DOM via Chrome DevTools Protocol (390x844).
 * Tanpa dependensi: Chrome headless + WebSocket bawaan Node >= 22.
 *
 * Memverifikasi:
 *  - band video hero di atas halaman, di bawah header, tanpa menabrak drawer
 *  - section Tentang: bar kontrol prev/indikator/next simetris & sejajar
 *  - carousel bereaksi: klik next mengubah index aktif, drag/indikator sinkron
 *  - ukuran judul section publik vs /admin
 *
 * Pakai: node scripts/dom-check.mjs [baseUrl]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.argv[2] ?? 'http://127.0.0.1:5173'
const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 9224
const WIDTH = 390
const HEIGHT = 844
const OUT = mkdtempSync(join(tmpdir(), 'roh-dom-'))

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
const check = (name, cond, detail = '') => {
  if (cond) console.log(`PASS  ${name}`)
  else {
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`)
    failed++
  }
}

const waitFor = async (selector, timeout = 8000) => {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    const found = await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`)
    if (found) return true
    await sleep(200)
  }
  return false
}

const waitGone = async (selector, timeout = 8000) => {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    if (!(await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`))) return true
    await sleep(200)
  }
  return false
}

/* ---------------- 1. Home: hero band + carousel kontrol ---------------- */
await S('Page.navigate', { url: BASE + '/' })
await sleep(400)
await waitFor('.hero')
/* Intro gate menutup layar ±1.8 dtk; tunggu sampai hilang sebelum mengukur. */
const introGone = await waitGone('.intro-gate')
check('Beranda: intro gate hilang otomatis', introGone)
await waitFor('.about-dot', 30000)
await sleep(600)

const home = await evaluate(`(() => {
  const q = (s) => document.querySelector(s)
  const rect = (el) => {
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { top: r.top, left: r.left, width: r.width, height: r.height }
  }
  const header = q('.site-header')
  const hero = q('.hero.hero-photo')
  const heroVideo = q('video:not(.intro-video)')
  const heroH1 = q('.hero h1')
  const controls = q('.about-controls')
  const prev = q('.about-controls .about-nav-prev')
  const next = q('.about-controls .about-nav-next')
  const dots = q('.about-controls .about-dots')
  const dotActive = q('.about-dot.is-active')
  const track = q('.about-viewport')
  const title = q('.section-title')
  const panel = q('.about-panel')
  const cs = (el, p) => el ? getComputedStyle(el)[p] : null
  const h1r = rect(heroH1)
  const hit = h1r ? document.elementFromPoint(h1r.left + h1r.width / 2, h1r.top + h1r.height / 2) : null
  return {
    header: rect(header),
    hero: rect(hero),
    heroInnerZ: Number(cs(q('.hero-inner'), 'zIndex')) || 0,
    heroMediaZ: Number(cs(q('.hero-media'), 'zIndex')) || 0,
    h1Clickable: hit ? !!hit.closest('.hero') : false,
    heroVideoExists: !!heroVideo,
    bar: rect(controls),
    prev: rect(prev),
    inds: rect(dots),
    indsWrap: rect(dots),
    next: rect(next),
    trackOverflow: cs(track, 'overflowX'),
    activeIdx: dotActive ? [...document.querySelectorAll('.about-dot')].indexOf(dotActive) : -1,
    indCount: document.querySelectorAll('.about-dot').length,
    panelCount: document.querySelectorAll('.about-panel').length,
    titleFont: title ? parseFloat(getComputedStyle(title).fontSize) : 0,
    panelW: panel ? panel.offsetWidth : 0,
    docW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  }
})()`)

check('Beranda: hero tepat di bawah header', home.hero && home.header && Math.abs(home.hero.top - home.header.top - home.header.height) < 2, `hero.top=${home.hero?.top} header.bottom=${home.header ? home.header.top + home.header.height : null}`)
check('Beranda: elemen <video> hero terpasang', home.heroVideoExists)
check('Beranda: teks hero di lapisan atas media', home.heroInnerZ > home.heroMediaZ, `inner=${home.heroInnerZ} media=${home.heroMediaZ}`)
check('Beranda: judul hero bisa diklik/di-hover', home.h1Clickable)
check(
  'Tentang: indikator bar di bawah track, terpusat (prev/next sudah dihapus)',
  home.inds && !home.prev && !home.next && home.inds.top >= home.bar.top &&
    Math.abs((home.inds.left + home.inds.width / 2) - (home.bar.left + home.bar.width / 2)) < 2,
  JSON.stringify({ bar: home.bar, inds: home.inds, prev: home.prev }),
)
check('Tentang: track horizontal scroll (swipe)', home.trackOverflow === 'auto', `overflow-x=${home.trackOverflow}`)
check('Tentang: 4 panel, 4 indikator, index awal 0', home.panelCount === 4 && home.indCount === 4 && home.activeIdx === 0, JSON.stringify({ panels: home.panelCount, inds: home.indCount, active: home.activeIdx }))
check('Judul section publik diskalakan jelas (>= 26px @390)', home.titleFont >= 26, `${home.titleFont}px`)
check('390x844: tanpa overflow horizontal', home.docW <= home.clientW, `${home.docW} > ${home.clientW}`)

/* Klik indikator ke-3 -> index melompat (prev/next sudah dihapus Putaran 21). */
const afterNext = await evaluate(`(async () => {
  const dot = document.querySelectorAll('.about-dot')[1]
  dot?.click()
  await new Promise(r => setTimeout(r, 700))
  const active = document.querySelector('.about-dot.is-active')
  const idx = [...document.querySelectorAll('.about-dot')].indexOf(active)
  const track = document.querySelector('.about-viewport')
  return { idx, scrollLeft: track.scrollLeft }
})()`)
check('Tentang: klik indikator memajukan index aktif', afterNext.idx === 1, `idx=${afterNext.idx}`)
check('Tentang: track bergeser via scrollLeft (bukan transform)', afterNext.scrollLeft > 0, `scrollLeft=${afterNext.scrollLeft}`)

/* Klik indikator ke-3 -> index melompat. */
const afterInd = await evaluate(`(async () => {
  document.querySelectorAll('.about-dot')[2].click()
  await new Promise(r => setTimeout(r, 700))
  const active = document.querySelector('.about-dot.is-active')
  return [...document.querySelectorAll('.about-dot')].indexOf(active)
})()`)
check('Tentang: indikator bar bisa diklik', afterInd === 2, `idx=${afterInd}`)

/* Drawer nav harus di atas band hero. */
const layers = await evaluate(`(() => {
  const header = document.querySelector('.site-header')
  const band = document.querySelector('.page-effects')
  const drawer = document.querySelector('.mobile-drawer')
  const cs = (el) => el ? Number(getComputedStyle(el).zIndex) || 0 : null
  return { header: cs(header), band: cs(band), drawer: cs(drawer) }
})()`)
check('Z-index: header > band video', layers.header > (layers.band ?? 0), JSON.stringify(layers))

/* Drag gesture (pointer) -> scroll maju lewat pointerdown/move/up nyata.
   Kartu 78% lebar viewport, jadi di 1280px pun masih bisa digeser. */
await S('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false })
await sleep(600)
const afterDrag = await evaluate(`(async () => {
  const track = document.querySelector('.about-viewport')
  track.scrollLeft = 0
  await new Promise(res => setTimeout(res, 300))
  const r = track.getBoundingClientRect()
  const y = r.top + 40
  const fire = (type, x) => track.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true }))
  const before = track.scrollLeft
  fire('pointerdown', r.left + 500)
  for (let x = 500; x >= 300; x -= 25) { fire('pointermove', r.left + x); await new Promise(res => setTimeout(res, 16)) }
  const during = track.scrollLeft
  fire('pointerup', r.left + 300)
  await new Promise(res => setTimeout(res, 900))
  return { before, during, after: track.scrollLeft, scrollable: track.scrollWidth > track.clientWidth }
})()`)
check('Tentang: gesture drag kiri menggeser carousel', afterDrag.scrollable && afterDrag.during > afterDrag.before, JSON.stringify(afterDrag))

/* Dark mode: judul section & panel tetap kontras. */
const dark = await evaluate(`(async () => {
  document.documentElement.dataset.theme = 'dark'
  await new Promise(res => setTimeout(res, 300))
  const title = document.querySelector('.section-title')
  const panel = document.querySelector('.about-panel')
  const h4 = document.querySelector('.about-panel h4')
  const lum = (c) => {
    const m = c.match(/[\\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
    return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]
  }
  const bgOf = (el) => { let n = el; while (n) { const b = getComputedStyle(n).backgroundColor; if (b && b !== 'rgba(0, 0, 0, 0)' && b !== 'transparent') return b; n = n.parentElement } return 'rgb(255,255,255)' }
  const ratio = (el) => { const a = lum(getComputedStyle(el).color), b = lum(bgOf(el)); const [hi, lo] = a > b ? [a, b] : [b, a]; return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100 }
  const res = { title: ratio(title), panelH4: ratio(h4), panelBg: getComputedStyle(panel).backgroundColor, theme: document.documentElement.dataset.theme }
  document.documentElement.dataset.theme = 'light'
  return res
})()`)
check('Dark mode: kontras judul section >= 4.5', dark.title >= 4.5, JSON.stringify(dark))
check('Dark mode: kontras judul panel >= 4.5', dark.panelH4 >= 4.5, `${dark.panelH4}`)

/* ---------------- 2. Halaman dalam: hero halaman tetap waras ------------- */
for (const route of ['/layanan', '/tentang']) {
  await S('Page.navigate', { url: BASE + route })
  await sleep(400)
  await waitFor('.hero.hero-photo, main h1', 30000)
  await waitGone('.intro-gate')
  await sleep(800)
  const page = await evaluate(`(() => {
    const header = document.querySelector('.site-header')
    const hero = document.querySelector('.hero.hero-photo') ?? document.querySelector('.page-hero')
    const content = document.querySelector('.hero h1, .page-hero h1, main h1')
    const rect = (el) => el ? el.getBoundingClientRect() : null
    const headerBottom = rect(header)?.bottom ?? 0
    const firstSection = document.querySelector('main section, main .page-hero, main > div')
    const firstTop = rect(firstSection)?.top ?? null
    const hit = content ? document.elementFromPoint(rect(content).left + 8, rect(content).top + 8) : null
    const video = document.querySelector('video:not(.intro-video):not(.hero-video)')
    const band = document.querySelector('.page-effects')
    return {
      headerBottom,
      heroTop: rect(hero)?.top ?? null,
      firstTop,
      videoExists: !!video,
      bandExists: !!band,
      contentExists: !!content,
      contentClickable: hit ? !!hit.closest('main') : false,
      hitDesc: hit ? (hit.className && typeof hit.className === 'string' ? hit.className : hit.tagName) : 'none',
      docW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    }
  })()`)
  check(`${route}: hero halaman tepat di bawah header`, page.heroTop !== null && Math.abs(page.heroTop - page.headerBottom) < 2, `hero=${page.heroTop} header=${page.headerBottom}`)
  check(`${route}: judul hero ada dan bisa diklik/di-hover`, page.contentExists && page.contentClickable, `hit=${page.hitDesc} top=${page.heroTop}`)
  check(`${route}: band video tidak dipasang (dihapus)`, !page.videoExists && !page.bandExists)
  check(`${route}: 390x844 tanpa overflow`, page.docW <= page.clientW, `${page.docW} > ${page.clientW}`)
}

/* ---------------- 3. /admin: skala judul tetap ringkas ---------------- */
await S('Page.navigate', { url: BASE + '/admin' })
await sleep(400)
await waitFor('.admin-auth-card, .admin-shell, h1', 30000)
await sleep(1200)
const admin = await evaluate(`(() => {
  const h = document.querySelector('.admin-auth-card h1, .admin-shell h1, .admin-shell h2, h1, h2')
  return { font: h ? parseFloat(getComputedStyle(h).fontSize) : 0, text: h?.textContent?.trim().slice(0, 40) }
})()`)
check('/admin: judul ringkas (< 32px)', admin.font > 0 && admin.font < 32, `${admin.font}px "${admin.text}"`)

console.log(failed === 0 ? '\nDOM check lulus.' : `\n${failed} pemeriksaan gagal.`)
ws.close()
chrome.kill()
process.exit(failed === 0 ? 0 : 1)
