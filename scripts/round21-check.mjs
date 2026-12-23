/**
 * Verifikasi Putaran 21 di Chrome headless (CDP), 1280x720 dan 390x844.
 * Tanpa dependensi: Chrome + WebSocket bawaan Node >= 22.
 *
 * Cek:
 *  - header desktop: PillNav tampil, hamburger tampil, TANPA tema/suara/konsultasi
 *  - mobile: bottom nav tampil, tidak menutupi launcher AI
 *  - hero: video benar-benar memutar aset lokal yang ada; poster = first paint
 *  - Beranda: tanpa animasi latar pada section
 *  - tentang: viewport horizontal scroll + snap + tombol prev/next simetris
 *
 * Pakai: node scripts/round21-check.mjs [baseUrl]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.argv[2] ?? 'http://127.0.0.1:5173'
const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 9227
const OUT = mkdtempSync(join(tmpdir(), 'roh-r21-'))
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

/* ---------------------------- Desktop 1280x720 --------------------------- */
await viewport(1280, 720, false)
await S('Page.navigate', { url: BASE + '/' })
await sleep(500)
if (!(await waitFor('.site-header'))) {
  console.error('FAIL  Header tidak pernah muncul (halaman kosong).')
  process.exit(1)
}
await waitGone('.intro-gate')
await sleep(800)

const desktop = await evaluate(`(() => {
  const q = (s) => document.querySelector(s)
  const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0 }
  const header = q('.site-header')
  const headerText = header ? header.textContent : ''
  const portal = q('.header-portal')
  const hamburger = q('.nav-toggle')
  const pillnav = q('.site-pillnav')
  const bottom = q('.bottom-nav')
  return {
    pillnavVisible: vis(pillnav),
    pillLinks: document.querySelectorAll('.pill-nav-link').length,
    indicator: !!q('.pill-nav-indicator'),
    hamburgerVisible: vis(hamburger),
    themeToggleInHeader: !!header?.querySelector('.theme-toggle'),
    soundToggleInHeader: !!header?.querySelector('.sound-toggle'),
    headerHasKonsultasi: /Konsultasi/.test(headerText),
    portalVisible: vis(portal),
    bottomNavVisible: vis(bottom),
    docW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  }
})()`)
check('Desktop: PillNav tampil (6 tautan)', desktop.pillnavVisible && desktop.pillLinks === 6, JSON.stringify(desktop))
check('Desktop: hamburger tampil', desktop.hamburgerVisible)
check('Desktop: Theme toggle TIDAK di header', !desktop.themeToggleInHeader)
check('Desktop: SFX toggle TIDAK di header', !desktop.soundToggleInHeader)
check('Desktop: tombol Konsultasi TIDAK di header', !desktop.headerHasKonsultasi)
check('Desktop: bottom nav disembunyikan', !desktop.bottomNavVisible)
check('1280x720: tanpa overflow horizontal', desktop.docW <= desktop.clientW + 1, `${desktop.docW} > ${desktop.clientW}`)

/* Hamburger di desktop membuka drawer lengkap (tema/suara/konsultasi di dalam). */
const drawer = await evaluate(`(async () => {
  document.querySelector('.nav-toggle').click()
  await new Promise(r => setTimeout(r, 400))
  const d = document.querySelector('.mobile-drawer')
  const has = (s) => !!d?.querySelector(s)
  const text = d?.textContent ?? ''
  const res = { open: !!d, theme: has('.theme-toggle'), sound: has('.sound-toggle'), konsultasi: /Konsultasi/.test(text) }
  document.querySelector('.mobile-drawer .btn-icon')?.click()
  await new Promise(r => setTimeout(r, 300))
  res.closed = !document.querySelector('.mobile-drawer')
  return res
})()`)
check('Desktop: hamburger membuka drawer berisi tema/konsultasi (suara dihapus Putaran 23)', drawer.open && drawer.theme && drawer.konsultasi, JSON.stringify(drawer))
check('Drawer bisa ditutup', drawer.closed)

/* Hero video: aset lokal ada & benar-benar playing. */
const hero = await evaluate(`(async () => {
  const v = document.querySelector('.hero-video')
  if (!v) return { exists: false }
  for (let i = 0; i < 40 && v.readyState < 3; i++) await new Promise(r => setTimeout(r, 200))
  await new Promise(r => setTimeout(r, 500))
  const bg = getComputedStyle(document.querySelector('.hero-bg'))
  const media = document.querySelector('.hero-media').getBoundingClientRect()
  const inner = document.querySelector('.hero-inner').getBoundingClientRect()
  const heroBox = document.querySelector('.hero.hero-photo').getBoundingClientRect()
  return {
    exists: true,
    src: v.currentSrc,
    readyState: v.readyState,
    paused: v.paused,
    currentTime: v.currentTime,
    videoWidth: v.videoWidth,
    videoHeight: v.videoHeight,
    isReadyClass: v.classList.contains('is-ready'),
    opacity: getComputedStyle(v).opacity,
    posterFirstPaint: bg.backgroundImage.includes('galeri-lobi-kantor'),
    heroBgUrl: bg.backgroundImage.slice(0, 140),
    heroBgOpaque: Number(bg.opacity) > 0.9,
    innerInsideMedia: inner.left >= media.left - 1 && inner.right <= media.right + 1 && inner.top >= heroBox.top - 1 && inner.bottom <= heroBox.bottom + 1,
    mediaCoversHero: Math.abs(media.width - heroBox.width) < 2 && Math.abs(media.height - heroBox.height) < 2,
  }
})()`)
check('Hero: <video> terpasang dengan aset lokal yang ada', hero.exists && hero.src.endsWith('/media/intro-sapahukum.webm'), hero.src)
check('Hero: video benar-benar memutar (readyState>=2, tidak paused)', hero.readyState >= 2 && !hero.paused && hero.currentTime > 0, JSON.stringify({ rs: hero.readyState, paused: hero.paused, t: hero.currentTime }))
check('Hero: dimensi video ter-decode', hero.videoWidth > 0 && hero.videoHeight > 0, `${hero.videoWidth}x${hero.videoHeight}`)
check('Hero: poster tampil di first paint (hero-bg)', hero.posterFirstPaint && hero.heroBgOpaque, hero.heroBgUrl)
check('Hero: .hero-inner di dalam area .hero-media', hero.innerInsideMedia)
check('Hero: .hero-media menutup penuh .hero', hero.mediaCoversHero)

/* Hero frameless: judul h1 nyata & CTA langsung di aliran hero, tanpa kartu. */
const heroFrameless = await evaluate(`(() => {
  const inner = document.querySelector('.hero-inner')
  const h1 = document.querySelector('.hero h1')
  const actions = document.querySelector('.hero-actions')
  const spicy = document.querySelector('.hero .sr83-card, .hero .hero-spicy, .hero .card')
  const h1cs = h1 ? getComputedStyle(h1) : null
  void h1cs
  const lum = (c) => { const m = c.match(/[\\d.]+/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2] }
  const bgOf = (el) => { let n = el; while (n) { const b = getComputedStyle(n).backgroundColor; if (b && b !== 'rgba(0, 0, 0, 0)' && b !== 'transparent') return b; n = n.parentElement } return 'rgb(255,255,255)' }
  const ratio = (el) => { const a = lum(getComputedStyle(el).color), b = lum(bgOf(el)); const [hi, lo] = a > b ? [a, b] : [b, a]; return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100 }
  const cta = actions?.querySelector('.btn-cta')
  const themeNow = document.documentElement.dataset.theme
  document.documentElement.dataset.theme = 'dark'
  const darkTitle = h1 ? ratio(h1) : 0
  document.documentElement.dataset.theme = 'light'
  const lightTitle = h1 ? ratio(h1) : 0
  document.documentElement.dataset.theme = themeNow ?? 'light'
  return {
    h1Visible: !!h1 && h1.getBoundingClientRect().height > 0 && !h1.classList.contains('visually-hidden'),
    h1Text: h1?.textContent?.trim() ?? '',
    hasActions: !!actions && actions.querySelectorAll('a').length >= 2,
    hasCta: !!cta,
    wrapperCard: !!spicy,
    innerDisplay: getComputedStyle(inner).display,
    lightTitle, darkTitle,
    ctaTouch: cta ? cta.getBoundingClientRect().height : 0,
  }
})()`)
check('Hero frameless: h1 nyata (bukan visually-hidden)', heroFrameless.h1Visible, JSON.stringify({ text: heroFrameless.h1Text }))
check('Hero frameless: CTA utama + sekunder langsung di aliran', heroFrameless.hasActions && heroFrameless.hasCta)
check('Hero frameless: tanpa kartu pembungkus', !heroFrameless.wrapperCard)
check('Hero: kontras judul >= 4.5 (light & dark)', heroFrameless.lightTitle >= 4.5 && heroFrameless.darkTitle >= 4.5, JSON.stringify({ light: heroFrameless.lightTitle, dark: heroFrameless.darkTitle }))
check('Hero: CTA tinggi sentuh >= 44px', heroFrameless.ctaTouch >= 44, `${heroFrameless.ctaTouch}`)

/* Beranda: tidak ada animasi latar pada section Beranda. */
const anim = await evaluate(`(() => {
  const running = []
  for (const el of document.querySelectorAll('main *')) {
    const cs = getComputedStyle(el)
    if (cs.animationName !== 'none' && cs.animationPlayState === 'running') {
      running.push((el.className && typeof el.className === 'string' ? el.className.split(' ')[0] : el.tagName) + '::' + cs.animationName)
    }
  }
  return { running: [...new Set(running)], backdrops: document.querySelectorAll('.page-backdrop, .dot-grid, .particle-canvas').length }
})()`)
check('Beranda: tanpa latar animasi (page-backdrop/dot-grid/partikel)', anim.backdrops === 0, JSON.stringify(anim))
check(
  'Beranda: tidak ada animasi latar berjalan di main',
  anim.running.every((a) => a.startsWith('marquee-track') || a.startsWith('hero-video')),
  JSON.stringify(anim.running),
)

/* Tentang: horizontal scroll + snap + drag, indikator bar saja (no prev/next). */
await viewport(390, 844, true)
await S('Page.navigate', { url: BASE + '/' })
await sleep(500)
await waitFor('.site-header')
await waitGone('.intro-gate')
await waitFor('.about-viewport')
await sleep(800)

const about = await evaluate(`(async () => {
  const box = document.querySelector('.about-viewport')
  const cs = getComputedStyle(box)
  const panels = [...box.querySelectorAll('.about-panel')]
  const dots = [...document.querySelectorAll('.about-dot')]
  const dotsWrap = document.querySelector('.about-dots')
  const dr = dotsWrap.getBoundingClientRect()
  const dotRect = dots[0]?.getBoundingClientRect()
  // drag desktop (pointer mouse) maju
  const r = box.getBoundingClientRect()
  const fire = (type, x) => box.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: r.top + 40, pointerId: 1, pointerType: 'mouse', isPrimary: true }))
  const beforeDrag = box.scrollLeft
  fire('pointerdown', r.left + 600)
  for (let x = 600; x >= 340; x -= 25) { fire('pointermove', r.left + x); await new Promise(res => setTimeout(res, 16)) }
  const duringDrag = box.scrollLeft
  fire('pointerup', r.left + 340)
  await new Promise(res => setTimeout(res, 900))
  const afterDrag = box.scrollLeft
  // indikator bar ikut posisi
  await new Promise(r2 => setTimeout(r2, 300))
  const activeIdx = dots.findIndex(d => d.classList.contains('is-active'))
  const activeW = dots[activeIdx]?.getBoundingClientRect().width ?? 0
  const idleW = dots.find((d, i) => i !== activeIdx)?.getBoundingClientRect().width ?? 0
  // klik indikator ke-2 -> geser
  dots[2]?.click()
  await new Promise(res => setTimeout(res, 900))
  const afterDot = box.scrollLeft
  const snap = cs.scrollSnapType
  const itemSnap = getComputedStyle(panels[0]).scrollSnapAlign
  return {
    overflowX: cs.overflowX,
    snap, itemSnap,
    panelCount: panels.length,
    scrollable: box.scrollWidth > box.clientWidth,
    dragMoved: duringDrag > beforeDrag && afterDrag > beforeDrag,
    prevExists: !!document.querySelector('.about-nav-prev'),
    nextExists: !!document.querySelector('.about-nav-next'),
    dotsCount: dots.length,
    dotsBelowTrack: dr.top >= box.getBoundingClientRect().bottom - 2,
    dotsCentered: Math.abs((dr.left + dr.width / 2) - (box.getBoundingClientRect().left + box.getBoundingClientRect().width / 2)) < 4,
    dotSize: dotRect ? { w: dotRect.width, h: dotRect.height } : null,
    activeIdx, activeW, idleW,
    dotClickMoved: afterDot > afterDrag + 10,
  }
})()`)
check('Tentang: 4 panel horizontal', about.panelCount === 4 && about.scrollable, JSON.stringify(about))
check('Tentang: overflow-x auto', about.overflowX === 'auto')
check('Tentang: scroll-snap-type x mandatory', /x mandatory/.test(about.snap), about.snap)
check('Tentang: panel scroll-snap-align', about.itemSnap === 'center', about.itemSnap)
check('Tentang: drag mouse menggeser', about.dragMoved)
check('Tentang: tombol prev/next sudah dihapus', !about.prevExists && !about.nextExists)
check('Tentang: indikator bar 4 butir di bawah track, terpusat', about.dotsCount === 4 && about.dotsBelowTrack && about.dotsCentered, JSON.stringify({ n: about.dotsCount, below: about.dotsBelowTrack, centered: about.dotsCentered }))
check('Tentang: butir aktif lebih panjang (bar bergerak)', about.activeW > about.idleW, `${about.activeW} vs ${about.idleW}`)
check('Tentang: klik indikator menggeser track', about.dotClickMoved)
await viewport(1280, 720, false)

/* ----------------------------- Mobile 390x844 ---------------------------- */
await viewport(390, 844, true)
await S('Page.navigate', { url: BASE + '/' })
await sleep(500)
if (!(await waitFor('.site-header'))) {
  console.error('FAIL  Header tidak pernah muncul (mobile).')
  process.exit(1)
}
await waitGone('.intro-gate')
await sleep(1200)

const mobile = await evaluate(`(async () => {
  const q = (s) => document.querySelector(s)
  const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0 }
  await new Promise(r => setTimeout(r, 1500))
  const bottom = q('.bottom-nav')
  const launcher = q('.ai-launcher')
  const br = bottom?.getBoundingClientRect()
  const lr = launcher?.getBoundingClientRect()
  const overlap = br && lr ? !(lr.bottom <= br.top || lr.top >= br.bottom || lr.right <= br.left || lr.left >= br.right) : null
  return {
    bottomVisible: vis(bottom),
    bottomItems: bottom ? bottom.querySelectorAll('a, button').length : 0,
    pillnavVisible: vis(q('.site-pillnav')),
    launcherVisible: vis(launcher),
    launcherAboveBottomNav: br && lr ? lr.bottom <= br.top + 1 : null,
    overlap,
    footerMargin: getComputedStyle(q('.site-footer')).marginBottom,
    docW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
  }
})()`)
check('Mobile: bottom nav tampil', mobile.bottomVisible, JSON.stringify(mobile))
check('Mobile: PillNav disembunyikan', !mobile.pillnavVisible)
check('Mobile: tombol AI tidak tertutup bottom nav', mobile.launcherVisible && mobile.launcherAboveBottomNav && !mobile.overlap, JSON.stringify({ above: mobile.launcherAboveBottomNav, overlap: mobile.overlap }))
check('390x844: tanpa overflow horizontal', mobile.docW <= mobile.clientW, `${mobile.docW} > ${mobile.clientW}`)

/* Bottom nav: item terakhir = Masuk / Daftar, bukan Menu. */
const bottomAuth = await evaluate(`(() => {
  const bar = document.querySelector('.bottom-nav')
  const links = [...bar.querySelectorAll('a')]
  const last = links[links.length - 1]
  const text = last?.textContent ?? ''
  return {
    count: links.length,
    lastText: text.trim(),
    lastHref: last?.getAttribute('href'),
    hasMenuButton: !!bar.querySelector('button'),
    maskerVisible: (() => { const el = document.querySelector('.bottom-nav-auth span'); if (!el) return null; return el.scrollWidth <= el.clientWidth + 1 })(),
  }
})()`)
check('Bottom nav: item terakhir Masuk / Daftar → /masuk', /Masuk/.test(bottomAuth.lastText) && bottomAuth.lastHref === '/masuk', JSON.stringify(bottomAuth))
check('Bottom nav: tidak ada tombol Menu', !bottomAuth.hasMenuButton)
check('Bottom nav: label tidak terpotong (390)', bottomAuth.maskerVisible)

/* Footer: versi mobile tampil dengan accordion + hak cipta; desktop disembunyikan. */
const footers = await evaluate(`(() => {
  const vis = (el) => { if (!el) return false; const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && r.width > 0 && r.height > 0 }
  const mob = document.querySelector('.footer-mobile')
  const desk = document.querySelector('.footer-desktop')
  const accs = [...document.querySelectorAll('.footer-acc')]
  return {
    mobileVisible: vis(mob),
    desktopVisible: vis(desk),
    accordions: accs.length,
    details: accs.every(a => a.tagName === 'DETAILS'),
    copy: mob?.querySelector('.footer-copy')?.textContent?.trim() ?? '',
  }
})()`)
check('Footer mobile: versi ringkas tampil', footers.mobileVisible, JSON.stringify(footers))
check('Footer mobile: footer desktop disembunyikan', !footers.desktopVisible)
check('Footer mobile: 3 accordion + hak cipta', footers.accordions === 3 && footers.details && /©/.test(footers.copy), JSON.stringify(footers))

const mobileAbout = await evaluate(`(() => {
  const box = document.querySelector('.about-viewport')
  const panel = box.querySelector('.about-panel')
  return { scrollable: box.scrollWidth > box.clientWidth, panelW: panel.offsetWidth, boxW: box.clientWidth }
})()`)
check('Mobile: tentang tetap bisa di-swipe horizontal', mobileAbout.scrollable, JSON.stringify(mobileAbout))

/* -------------------- KPI 3D + tipografi (desktop) ----------------------- */
await viewport(1280, 720, false)
await S('Page.navigate', { url: BASE + '/' })
await sleep(500)
await waitFor('.site-header')
await waitGone('.intro-gate')
await waitFor('.monitor-kpis', 30000)
await sleep(1200)

const kpi = await evaluate(`(async () => {
  try {
  const cards = [...document.querySelectorAll('.monitor-kpi')]
  if (!cards.length) return { count: 0 }
  const heights = cards.map(c => Math.round(c.getBoundingClientRect().height))
  const card = cards[0]
  const r = card.getBoundingClientRect()
  const fire = (type, x, y) => card.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', isPrimary: true }))
  fire('pointermove', r.left + r.width * 0.85, r.top + r.height * 0.2)
  await new Promise(res => setTimeout(res, 120))
  const tilt = { rx: card.style.getPropertyValue('--kpi-rx'), ry: card.style.getPropertyValue('--kpi-ry'), transform: getComputedStyle(card).transform }
  fire('pointerdown', r.left + r.width / 2, r.top + r.height / 2)
  await new Promise(res => setTimeout(res, 120))
  const pressed = card.classList.contains('is-pressed')
  fire('pointerup', r.left + r.width / 2, r.top + r.height / 2)
  card.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, relatedTarget: document.body }))
  await new Promise(res => setTimeout(res, 400))
  const resetRy = card.style.getPropertyValue('--kpi-ry')
  // tipografi
  const eyebrow = document.querySelector('.eyebrow:not(.eyebrow-light)')
  const sectionTitle = document.querySelector('.section-title')
  const galeriDesc = document.querySelector('#galeri-title')?.closest('.section-head-row')?.querySelector('.eyebrow-desc')
  const monitorDesc = document.querySelector('.monitor-head .eyebrow-desc')
  const lum = (c) => { const m = (c.match(/[\\d.]+/g) ?? []).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }); return 0.2126 * (m[0] ?? 0) + 0.7152 * (m[1] ?? 0) + 0.0722 * (m[2] ?? 0) }
  const bgOf = (el) => { let n = el; while (n) { const b = getComputedStyle(n).backgroundColor; if (b && b !== 'rgba(0, 0, 0, 0)' && b !== 'transparent') return b; n = n.parentElement } return 'rgb(255,255,255)' }
  const ratio = (el) => { const a = lum(getComputedStyle(el).color), b = lum(bgOf(el)); const [hi, lo] = a > b ? [a, b] : [b, a]; return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100 }
  const now = document.documentElement.dataset.theme
  document.documentElement.dataset.theme = 'dark'
  const eyebrowDark = eyebrow ? ratio(eyebrow) : 0
  document.documentElement.dataset.theme = 'light'
  const eyebrowLight = eyebrow ? ratio(eyebrow) : 0
  document.documentElement.dataset.theme = now ?? 'light'
  return {
    count: cards.length,
    heights,
    uniform: new Set(heights).size === 1,
    tilt,
    pressed,
    resetRy,
    eyebrowLight, eyebrowDark,
    titleFont: sectionTitle ? parseFloat(getComputedStyle(sectionTitle).fontSize) : 0,
    galeriDesc: galeriDesc?.textContent?.trim() ?? '',
    monitorDesc: monitorDesc?.textContent?.trim() ?? '',
    galeriWords: galeriDesc ? (galeriDesc.textContent ?? '').trim().split(/\s+/).length : 0,
    monitorWords: (monitorDesc?.textContent ?? '').trim().split(/\\s+/).length,
  }
  } catch (err) {
    return { count: -1, error: String(err && err.message || err) }
  }
})()`)
check('KPI: 3 kartu dengan tinggi seragam', kpi.count === 3 && kpi.uniform, JSON.stringify(kpi.heights))
check('KPI: micro-tilt saat pointer bergerak', Math.abs(parseFloat(kpi.tilt.ry)) > 1 && Math.abs(parseFloat(kpi.tilt.rx)) > 1 && kpi.tilt.transform.includes('matrix3d'), JSON.stringify(kpi.tilt))
check('KPI: klik memberi highlight', kpi.pressed)
check('KPI: tilt reset saat pointer keluar', parseFloat(kpi.resetRy || '0') === 0, kpi.resetRy)
check('Eyebrow: kontras >= 4.5 (light & dark)', kpi.eyebrowLight >= 4.5 && kpi.eyebrowDark >= 4.5, JSON.stringify({ light: kpi.eyebrowLight, dark: kpi.eyebrowDark }))
check('Judul section publik diskalakan ulang (<= 44px @1280)', kpi.titleFont > 0 && kpi.titleFont <= 44, `${kpi.titleFont}px`)
check('Galeri: deskripsi singkat dihapus (Putaran 23)', kpi.galeriWords === 0 && kpi.galeriDesc === '', `${kpi.galeriWords}: ${kpi.galeriDesc}`)
check('Progres: deskripsi singkat 6–10 kata', kpi.monitorWords >= 6 && kpi.monitorWords <= 10, `${kpi.monitorWords}: ${kpi.monitorDesc}`)

/* --------------------- Elicitation E2E di UI chat nyata ------------------ */
await viewport(1280, 720, false)
await S('Page.navigate', { url: BASE + '/' })
await sleep(500)
await waitFor('.site-header')
await waitGone('.intro-gate')
await sleep(400)

/* Seed riwayat chat dengan balasan model yang berisi tag mentah (deterministik). */
await evaluate(`localStorage.setItem('sapahukum.ai.history', JSON.stringify([
  { role: 'user', content: 'halo' },
  { role: 'assistant', content: 'Halo, saya CS SapaHukum.\\n<ElicitationsGroup label="Topik" message="Pilih topik yang Anda minati"><Elicitation label="Warisan" question="Ceritakan soal warisan" /><Elicitation label="Katalog" href="/layanan" /></ElicitationsGroup>\\nSisa mentah <Elicitation label="tanpa isi"> ini harus hilang.' },
]))`)
await S('Page.reload')
await sleep(500)
await waitFor('.ai-launcher-btn')
await sleep(500)

const elicit = await evaluate(`(async () => {
  document.querySelector('.ai-launcher-btn').click()
  await new Promise(r => setTimeout(r, 700))
  const bubbles = [...document.querySelectorAll('.ai-bubble-assistant')]
  const last = bubbles[bubbles.length - 1]
  const text = last?.textContent ?? ''
  const btns = [...(last?.querySelectorAll('.ai-elicit-btn') ?? [])]
  const userBefore = document.querySelectorAll('.ai-bubble-user').length
  btns[0]?.click()
  await new Promise(r => setTimeout(r, 700))
  const userBubbles = [...document.querySelectorAll('.ai-bubble-user')].map(b => b.textContent)
  return {
    rawTagVisible: /<\\/?Elicitations?(Group)?\\b/i.test(text),
    hasElicitCard: !!last?.querySelector('.ai-elicit'),
    buttonLabels: btns.map(b => b.textContent.trim()),
    userBefore,
    userAfter: userBubbles.length,
    lastUserText: userBubbles[userBubbles.length - 1],
    linkNavigates: btns[1] ? btns[1].textContent.trim() : null,
  }
})()`)
check('Chat: tidak ada tag Elicitation mentah di bubble', !elicit.rawTagVisible, JSON.stringify(elicit))
check('Chat: tag dirender jadi tombol interaktif', elicit.hasElicitCard && elicit.buttonLabels.length === 2, JSON.stringify(elicit.buttonLabels))
check(
  'Chat: klik tombol mengirim pertanyaan lanjutan',
  elicit.userAfter === elicit.userBefore + 1 && elicit.lastUserText === 'Ceritakan soal warisan',
  JSON.stringify({ before: elicit.userBefore, after: elicit.userAfter, text: elicit.lastUserText }),
)

/* Tombol tautan membuka rute internal. */
const elicitLink = await evaluate(`(async () => {
  const btns = [...document.querySelectorAll('.ai-elicit-btn')]
  const link = btns.find(b => b.textContent.includes('Katalog'))
  link?.click()
  await new Promise(r => setTimeout(r, 600))
  return { path: location.pathname, label: link?.textContent.trim() ?? null }
})()`)
check('Chat: tombol tautan berpindah rute', elicitLink.path === '/layanan', JSON.stringify(elicitLink))

/* Bersihkan riwayat seed. */
await evaluate(`localStorage.removeItem('sapahukum.ai.history')`)

/* Dark mode: kontras teks pill & bottom nav >= 4.5 atas latar sebenarnya. */
const darkContrast = await evaluate(`(async () => {
  const lum = (c) => {
    const m = (c.match(/[\\d.]+/g) ?? []).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
    return 0.2126 * (m[0] ?? 0) + 0.7152 * (m[1] ?? 0) + 0.0722 * (m[2] ?? 0)
  }
  const bgOf = (el) => { let n = el; while (n) { const b = getComputedStyle(n).backgroundColor; if (b && b !== 'rgba(0, 0, 0, 0)' && b !== 'transparent') return b; n = n.parentElement } return 'rgb(255,255,255)' }
  const ratio = (el, bgEl) => { const a = lum(getComputedStyle(el).color), b = lum(bgOf(bgEl ?? el)); const [hi, lo] = a > b ? [a, b] : [b, a]; return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100 }
  document.documentElement.dataset.theme = 'dark'
  // Tunggu sampai token dark benar-benar berlaku (CSS transisi warna bisa tertunda).
  const surfaceDark = () => {
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim()
    return bg.startsWith('#') && parseInt(bg.slice(1, 3), 16) < 0x60
  }
  for (let i = 0; i < 60 && !surfaceDark(); i++) await new Promise(r => setTimeout(r, 50))
  await new Promise(r => setTimeout(r, 700))
  const links = [...document.querySelectorAll('.pill-nav-link')].filter(l => !l.classList.contains('is-target'))
  const active = document.querySelector('.bottom-nav a')
  const res = { theme: document.documentElement.dataset.theme, pill: links.length ? Math.min(...links.map(l => ratio(l))) : 0, bottom: active ? ratio(active) : null }
  document.documentElement.dataset.theme = 'light'
  return res
})()`)
check('Dark mode: kontras tautan PillNav >= 4.5', darkContrast.pill >= 4.5, JSON.stringify(darkContrast))
if (darkContrast.bottom !== null) check('Dark mode: kontras bottom nav >= 4.5', darkContrast.bottom >= 4.5, `${darkContrast.bottom}`)

console.log(
  failed === 0
    ? '\nRound 21 check lulus: desktop 1280x720 + mobile 390x844.'
    : `\n${failed} pemeriksaan gagal.`,
)
ws.close()
chrome.kill()
process.exit(failed === 0 ? 0 : 1)
