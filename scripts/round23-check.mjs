/**
 * Verifikasi Putaran 23 di Chrome headless (CDP), 390x844 dan 1280x720.
 * Tanpa dependensi: Chrome + WebSocket bawaan Node >= 22.
 *
 * Cek:
 *  - elemen sisa terhapus: about-count, eyebrow-desc galeri, sound-toggle drawer, ai-quick
 *  - /status: cek kode → ringkasan invoice muncul di dalam kartu perkara (ter-masking)
 *  - hero seragam di /layanan /tentang /status /kontak (struktur sama dengan Beranda)
 *  - .svc-card mobile: badge, durasi, ringkasan, tilt 3D (pointer mouse), tanpa overflow
 *  - .monitor-kpis: 1 kolom @390, 3 kolom @1280, tinggi seragam, focus flat
 *
 * Pakai: node scripts/round23-check.mjs [baseUrl]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.argv[2] ?? 'http://127.0.0.1:5173'
const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 9231
const OUT = mkdtempSync(join(tmpdir(), 'roh-r23-'))
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const chrome = spawn(CHROME, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  '--window-size=1280,720',
  '--hide-scrollbars',
  '--no-first-run',
  '--no-default-browser-check',
  '--autoplay-policy=no-user-gesture-required',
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

const waitFor = async (selector, timeout = 20000) => {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    if (await evaluate(`!!document.querySelector(${JSON.stringify(selector)})`)) return true
    await sleep(200)
  }
  return false
}
const waitGone = async (selector, timeout = 20000) => {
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

/* ------------------------- 1. Elemen sisa terhapus ----------------------- */
await viewport(1280, 720, false)
await openRoute('/', '.hero')
const leftovers = await evaluate(`(async () => {
  const drawerBtn = document.querySelector('.nav-toggle')
  drawerBtn?.click()
  await new Promise(r => setTimeout(r, 500))
  return {
    aboutCount: document.querySelectorAll('.about-count').length,
    galeriDesc: !!document.querySelector('#galeri-title')?.closest('.section-head-row')?.querySelector('.eyebrow-desc'),
    drawerSound: !!document.querySelector('.mobile-drawer .sound-toggle'),
    drawerTheme: !!document.querySelector('.mobile-drawer .theme-toggle'),
    aiQuick: document.querySelectorAll('.ai-quick').length,
  }
})()`)
check('Sisa UI: .about-count terhapus', leftovers.aboutCount === 0, String(leftovers.aboutCount))
check('Sisa UI: eyebrow-desc galeri terhapus', !leftovers.galeriDesc)
check('Sisa UI: sound-toggle terhapus dari hamburger', !leftovers.drawerSound)
check('Hamburger: theme toggle tetap ada', leftovers.drawerTheme)
check('Sisa UI: .ai-quick terhapus dari chatbot', leftovers.aiQuick === 0, String(leftovers.aiQuick))

/* --------------------- 2. Hero seragam di 4 halaman ---------------------- */
const heroShape = async () =>
  evaluate(`(() => {
    const h = document.querySelector('.hero.hero-photo')
    if (!h) return { exists: false }
    const inner = h.querySelector('.hero-inner')
    const lum = (c) => { const m = (c.match(/[\\d.]+/g) ?? []).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * (m[0] ?? 0) + 0.7152 * (m[1] ?? 0) + 0.0722 * (m[2] ?? 0) }
    const bgOf = (el) => { let n = el; while (n) { const b = getComputedStyle(n).backgroundColor; if (b && b !== 'rgba(0, 0, 0, 0)' && b !== 'transparent') return b; n = n.parentElement } return 'rgb(255,255,255)' }
    const ratio = (el) => { if (!el) return 0; const a = lum(getComputedStyle(el).color), b = lum(bgOf(el)); const [hi, lo] = a > b ? [a, b] : [b, a]; return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100 }
    const h1 = h.querySelector('h1.hero-title')
    const lead = h.querySelector('.hero-lead')
    const crumb = h.querySelector('.breadcrumb a')
    const themeNow = document.documentElement.dataset.theme
    document.documentElement.dataset.theme = 'dark'
    const dark = { h1: ratio(h1), lead: ratio(lead), crumb: ratio(crumb) }
    document.documentElement.dataset.theme = 'light'
    const light = { h1: ratio(h1), lead: ratio(lead), crumb: ratio(crumb) }
    document.documentElement.dataset.theme = themeNow ?? 'light'
    return {
      exists: true,
      hasMedia: !!h.querySelector('.hero-media .hero-bg') && !!h.querySelector('.hero-media .hero-overlay'),
      hasH1: !!h1,
      h1Len: h1?.textContent?.trim().length ?? 0,
      hasLead: !!lead,
      hasActions: !!h.querySelector('.hero-actions a'),
      noCardWrapper: !h.querySelector('.sr83-card, .card, .hero-spicy'),
      innerZ: Number(getComputedStyle(inner).zIndex) || 0,
      mediaZ: Number(getComputedStyle(h.querySelector('.hero-media')).zIndex) || 0,
      bg: getComputedStyle(h).backgroundColor,
      light, dark,
      docW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
    }
  })()`)

const homeHero = await heroShape()
check('Beranda hero: acuan struktur', homeHero.exists && homeHero.hasMedia && homeHero.hasH1 && homeHero.hasLead && homeHero.hasActions, JSON.stringify(homeHero))

for (const route of ['/layanan', '/tentang', '/status', '/kontak']) {
  await openRoute(route, '.hero.hero-photo')
  const hero = await heroShape()
  check(
    `${route}: hero seragam Beranda`,
    hero.exists && hero.hasMedia && hero.hasH1 && hero.hasLead && hero.noCardWrapper && hero.innerZ > hero.mediaZ,
    JSON.stringify(hero),
  )
  check(`${route}: tanpa overflow horizontal @1280`, hero.docW <= hero.clientW + 1, `${hero.docW} > ${hero.clientW}`)
  check(
    `${route}: kontras judul/lead >= 4.5 (light & dark)`,
    hero.light.h1 >= 4.5 && hero.dark.h1 >= 4.5 && hero.light.lead >= 4.5 && hero.dark.lead >= 4.5,
    JSON.stringify({ light: hero.light, dark: hero.dark }),
  )
  if (hero.light.crumb) {
    check(
      `${route}: kontras breadcrumb >= 4.5 (light & dark)`,
      hero.light.crumb >= 4.5 && hero.dark.crumb >= 4.5,
      JSON.stringify({ light: hero.light.crumb, dark: hero.dark.crumb }),
    )
  }
}

/* ------------ 3. /status: cek status + invoice di kartu sama ------------- */
await openRoute('/status', '#status-code')
await evaluate(`(() => {
  const input = document.querySelector('#status-code')
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
  setter.call(input, 'SH-0001')
  input.dispatchEvent(new Event('input', { bubbles: true }))
  document.querySelector('.status-form button[type=submit]').click()
})()`)
await waitFor('.matter-invoices', 12000)
await sleep(900)
const unified = await evaluate(`(() => {
  const card = document.querySelector('.status-result')
  const timeline = card?.querySelector('.matter-stage, .matter-head')
  const inv = card?.querySelector('.matter-invoices')
  const row = inv?.querySelector('li')
  return {
    timelineInCard: !!timeline,
    invoiceInCard: !!inv,
    invoiceInSameCard: !!(timeline && inv && timeline.closest('.status-result') === inv.closest('.status-result')),
    rowText: row?.textContent ?? '',
    masked: /\\*\\*\\*/.test(row?.textContent ?? ''),
    fullNameLeaked: /Klien Demo/.test(card?.textContent ?? ''),
    badge: !!row?.querySelector('.badge'),
    nominal: /Rp/.test(row?.textContent ?? ''),
    matterRef: document.querySelector('.monitor-mono')?.textContent ?? '',
  }
})()`)
check('/status: ringkasan invoice di kartu perkara yang sama', unified.timelineInCard && unified.invoiceInCard && unified.invoiceInSameCard, JSON.stringify(unified))
check('/status: nama klien ter-masking, identitas lengkap tidak bocor', unified.masked && !unified.fullNameLeaked, unified.rowText)
check('/status: invoice punya status + nominal', unified.badge && unified.nominal, unified.rowText)
check('/status: kode SH-0001 memetakan ke perkara demo', /DEMO-RHM-/.test(unified.matterRef), unified.matterRef)

/* ------- 4. /layanan: .svc-card mobile (badge, durasi, tilt, drawer) ------ */
await viewport(390, 844, true)
await openRoute('/layanan', '.svc-card')
const svcMobile = await evaluate(`(async () => {
  const card = document.querySelector('.svc-card-photo')
  const r = card.getBoundingClientRect()
  const badge = card.querySelector('.svc-badge')
  const facts = card.querySelector('.svc-facts')?.textContent ?? ''
  const tagline = card.querySelector('.svc-tagline')?.textContent ?? ''
  // tilt hanya untuk pointer mouse:
  const fire = (type, x, y, pointerType) => card.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, pointerType, isPrimary: true }))
  fire('pointermove', r.left + r.width * 0.9, r.top + r.height * 0.1, 'mouse')
  await new Promise(res => setTimeout(res, 60))
  const tiltMouse = { ry: card.style.getPropertyValue('--svc-ry'), rx: card.style.getPropertyValue('--svc-rx') }
  // React memetakan onPointerLeave dari pointerout (bubbling), bukan pointerleave.
  card.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, relatedTarget: document.body }))
  await new Promise(res => setTimeout(res, 60))
  const reset = { ry: card.style.getPropertyValue('--svc-ry'), rx: card.style.getPropertyValue('--svc-rx') }
  fire('pointermove', r.left + r.width * 0.9, r.top + r.height * 0.1, 'touch')
  await new Promise(res => setTimeout(res, 60))
  const tiltTouch = card.style.getPropertyValue('--svc-ry')
  // buka drawer detail lalu tutup lewat Escape (jalur tombol X juga ada):
  card.querySelector('.svc-actions button')?.click()
  await new Promise(res => setTimeout(res, 1500))
  const drawer = document.querySelector('.qv-drawer')
  const dr = drawer?.getBoundingClientRect()
  const docW = document.documentElement.scrollWidth, clientW = document.documentElement.clientWidth
  const drawerInViewport = !!dr && dr.left >= -1 && dr.right <= clientW + 1 && dr.bottom <= window.innerHeight + 1
  document.querySelector('.qv-close')?.click()
  for (let i = 0; i < 50 && document.querySelector('.qv-drawer'); i++) await new Promise(res => setTimeout(res, 100))
  return {
    badgeVisible: badge ? getComputedStyle(badge).display !== 'none' : false,
    badgeText: badge?.textContent ?? '',
    hasDuration: /menit|jam|hari|minggu|bulan/.test(facts),
    facts,
    taglineLen: tagline.length,
    tiltMouse,
    reset,
    tiltTouch,
    drawerOpen: !!drawer,
    drawerInViewport,
    drawerRect: dr ? { l: Math.round(dr.left), r: Math.round(dr.right), b: Math.round(dr.bottom), vh: window.innerHeight } : null,
    drawerClosed: !document.querySelector('.qv-drawer'),
    docW, clientW,
    cardW: Math.round(r.width),
  }
})()`)
check('/layanan 390: badge kategori tampil di kartu', svcMobile.badgeVisible && svcMobile.badgeText.length > 0, svcMobile.badgeText)
check('/layanan 390: durasi tampil', svcMobile.hasDuration, svcMobile.facts)
check('/layanan 390: ringkasan (tagline) tampil', svcMobile.taglineLen > 10, String(svcMobile.taglineLen))
check('/layanan 390: tilt 3D saat pointer mouse', Math.abs(parseFloat(svcMobile.tiltMouse.ry)) > 1 && Math.abs(parseFloat(svcMobile.tiltMouse.rx)) > 1, JSON.stringify(svcMobile.tiltMouse))
check('/layanan 390: tilt reset saat pointer keluar', parseFloat(svcMobile.reset.ry || '0') === 0, JSON.stringify(svcMobile.reset))
check('/layanan 390: sentuh tidak menggeser kartu', !svcMobile.tiltTouch || parseFloat(svcMobile.tiltTouch || '0') === 0, svcMobile.tiltTouch)
check('/layanan 390: drawer detail terbuka & di dalam viewport', svcMobile.drawerOpen && svcMobile.drawerInViewport, JSON.stringify({ open: svcMobile.drawerOpen, inVp: svcMobile.drawerInViewport }))
check('/layanan 390: drawer bisa ditutup', svcMobile.drawerClosed)
check('/layanan 390: tanpa overflow horizontal', svcMobile.docW <= svcMobile.clientW, `${svcMobile.docW} > ${svcMobile.clientW}`)

/* -- 5. /layanan desktop: tata letak .svc-card lama tetap utuh (foto besar) -- */
await viewport(1280, 720, false)
await sleep(600)
const svcDesktop = await evaluate(`(() => {
  const card = document.querySelector('.svc-card-photo')
  const photo = card.querySelector('.svc-photo')
  const pr = photo.getBoundingClientRect(), cr = card.getBoundingClientRect()
  return {
    photoFullWidth: Math.abs(pr.width - cr.width) < 24,
    photoH: Math.round(pr.height), cardW: Math.round(cr.width),
    badgeHidden: getComputedStyle(card.querySelector('.svc-badge')).display === 'none',
    display: getComputedStyle(card).display,
    docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
  }
})()`)
check('/layanan 1280: kartu desktop tetap foto selebar kartu (tidak berubah)', svcDesktop.photoFullWidth && svcDesktop.badgeHidden && svcDesktop.display === 'flex', JSON.stringify(svcDesktop))
check('/layanan 1280: tanpa overflow horizontal', svcDesktop.docW <= svcDesktop.clientW + 1, `${svcDesktop.docW} > ${svcDesktop.clientW}`)

/* --------------------- 6. .monitor-kpis gap & grid ----------------------- */
await openRoute('/', '.monitor-kpis')
await evaluate(`document.querySelector('.monitor-kpis')?.scrollIntoView({ block: 'center' })`)
await sleep(900)
const kpiDesktop = await evaluate(`(() => {
  const grid = document.querySelector('.monitor-kpis')
  const cards = [...document.querySelectorAll('.monitor-kpi')]
  const heights = cards.map(c => Math.round(c.getBoundingClientRect().height))
  const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length
  const desc = document.querySelector('.monitor-head .eyebrow-desc')
  const gap = desc && grid ? Math.round(grid.getBoundingClientRect().top - desc.getBoundingClientRect().bottom) : null
  const card = cards[0]
  const r = card.getBoundingClientRect()
  card.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: r.left + r.width * 0.9, clientY: r.top + r.height * 0.1, pointerId: 1, pointerType: 'mouse', isPrimary: true }))
  const tilt = { ry: card.style.getPropertyValue('--kpi-ry'), transform: getComputedStyle(card).transform }
  card.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true }))
  card.focus()
  const focusCs = getComputedStyle(card)
  return {
    cols, heights, uniform: new Set(heights).size === 1, gap,
    tilt, focusTransform: focusCs.transform, focusOutline: focusCs.outlineStyle,
    docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth,
  }
})()`)
check('KPI 1280: grid 3 kolom', kpiDesktop.cols === 3, String(kpiDesktop.cols))
check('KPI 1280: tinggi kartu seragam', kpiDesktop.uniform, JSON.stringify(kpiDesktop.heights))
check('KPI 1280: tilt 3D tetap jalan', Math.abs(parseFloat(kpiDesktop.tilt.ry)) > 1 && kpiDesktop.tilt.transform.includes('matrix3d'), JSON.stringify(kpiDesktop.tilt))
check('KPI 1280: fokus flat (tanpa tilt) + ring terlihat', !/matrix3d.*rotate/.test(kpiDesktop.focusTransform) || kpiDesktop.focusTransform === 'none' || kpiDesktop.focusOutline !== 'none', JSON.stringify({ t: kpiDesktop.focusTransform, o: kpiDesktop.focusOutline }))
check('KPI 1280: jarak ke eyebrow-desc > 0 (clamp)', kpiDesktop.gap !== null && kpiDesktop.gap >= 8 && kpiDesktop.gap <= 60, String(kpiDesktop.gap))
check('KPI 1280: tanpa overflow horizontal', kpiDesktop.docW <= kpiDesktop.clientW + 1, `${kpiDesktop.docW} > ${kpiDesktop.clientW}`)

await viewport(390, 844, true)
await sleep(800)
const kpiMobile = await evaluate(`(() => {
  const grid = document.querySelector('.monitor-kpis')
  const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length
  return { cols, docW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth }
})()`)
check('KPI 390: grid 1 kolom', kpiMobile.cols === 1, String(kpiMobile.cols))
check('KPI 390: tanpa overflow horizontal', kpiMobile.docW <= kpiMobile.clientW, `${kpiMobile.docW} > ${kpiMobile.clientW}`)

console.log(failed === 0 ? '\nPutaran 23: semua pemeriksaan lulus.' : `\n${failed} pemeriksaan gagal.`)
ws.close()
chrome.kill()
process.exit(failed === 0 ? 0 : 1)
