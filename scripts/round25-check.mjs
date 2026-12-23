/**
 * Verifikasi Putaran 25 di Chrome headless (CDP), 390x844 dan 1280x720.
 *
 * Cek:
 *  - /layanan: tombol "Lihat detail lengkap" hilang dari qv-drawer,
 *    catalog-toolbar & catalog-filters sticky saat scroll.
 *  - /tentang: category-tabs punya panah + scroll bar, bisa digeser,
 *    kartu kategori punya foto latar, tilt 3D merespons mouse,
 *    FAQ: 10 item, satu-terbuka, sub-Q&A tampil & beranimasi,
 *    tanpa overflow horizontal.
 *
 * Pakai: node scripts/round25-check.mjs
 */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:5173'
const PORT = 9245
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const OUT = mkdtempSync(join(tmpdir(), 'r25-'))
const chromePaths = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
]
const chrome = spawn(chromePaths[0], [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-gpu',
  `--user-data-dir=${join(OUT, 'profile')}`,
  'about:blank',
])

async function fetchJson(url, retries = 60) {
  for (let i = 0; i < retries; i++) {
    try {
      const r = await fetch(url)
      if (r.ok) return await r.json()
    } catch {}
    await sleep(250)
  }
  throw new Error(`Chrome DevTools tidak siap: ${url}`)
}

const version = await fetchJson(`http://127.0.0.1:${PORT}/json/version`)
const ws = new WebSocket(version.webSocketDebuggerUrl)
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej })

let seq = 0
const pending = new Map()
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id)
    pending.delete(m.id)
    m.error ? reject(new Error(m.error.message)) : resolve(m.result)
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
const S = (m, p) => send(m, p, sessionId)

await S('Page.enable')
await S('Runtime.enable')

const evaluate = async (expression) => {
  const r = await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text ?? 'evaluate error')
  return r.result.value
}

const viewport = (width, height) =>
  S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 })

const waitFor = async (sel, tries = 60) => {
  for (let i = 0; i < tries; i++) {
    if (await evaluate(`!!document.querySelector(${JSON.stringify(sel)})`)) return
    await sleep(120)
  }
  throw new Error(`elemen tidak muncul: ${sel}`)
}

const waitGone = async (sel, tries = 60) => {
  for (let i = 0; i < tries; i++) {
    if (!(await evaluate(`!!document.querySelector(${JSON.stringify(sel)})`))) return
    await sleep(120)
  }
}

const openRoute = async (route, readySelector) => {
  for (let attempt = 0; attempt < 2; attempt++) {
    await S('Page.navigate', { url: BASE + route })
    await sleep(400)
    try {
      await waitFor(readySelector, 100)
      await waitGone('.intro-gate')
      await sleep(200)
      return
    } catch (err) {
      if (attempt === 1) throw err
    }
  }
}

const setViewport = async (w, h, mobile, route, sel) => {
  await viewport(w, h)
  await openRoute(route, sel)
}

let pass = 0
let fail = 0
const check = (name, ok, detail = '') => {
  if (ok) { pass++; console.log(`PASS  ${name}`) }
  else { fail++; console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`) }
}

const noOverflow = async (label) => {
  const r = await evaluate(`({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })`)
  check(`${label}: tanpa overflow horizontal`, r.sw <= r.cw, `${r.sw} > ${r.cw}`)
}

try {
  /* ------------------------- 1. /layanan drawer & sticky ------------------ */
  await setViewport(1280, 720, false, '/layanan', '.svc-card')

  const drawerBtn = await evaluate(`(async () => {
    const card = document.querySelector('.svc-card')
    card?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    card?.querySelector('button')?.click()
    for (let i = 0; i < 40; i++) {
      if (document.querySelector('.qv-drawer')) break
      await new Promise(r => setTimeout(r, 100))
    }
    const drawer = document.querySelector('.qv-drawer')
    if (!drawer) return { found: false }
    const links = [...drawer.querySelectorAll('a.btn')].map(a => ({ text: a.textContent.trim(), href: a.getAttribute('href') }))
    return { found: true, links }
  })()`)
  check('/layanan: qv-drawer terbuka', drawerBtn.found === true)
  check(
    '/layanan: tombol "Lihat detail lengkap" dihapus dari drawer',
    drawerBtn.found && !drawerBtn.links.some((l) => /detail/i.test(l.text) && l.href?.startsWith('/layanan/')),
    JSON.stringify(drawerBtn.links),
  )
  await evaluate(`document.querySelector('.qv-drawer .qv-close, .qv-drawer button[aria-label]')?.click()`)
  await sleep(300)

  const sticky = await evaluate(`(async () => {
    window.scrollTo(0, 0)
    const toolbar = document.querySelector('.catalog-toolbar')
    const filters = document.querySelector('.catalog-filters')
    const cs = (el) => el ? getComputedStyle(el) : null
    const before = { toolbar: toolbar?.getBoundingClientRect().top, filters: filters?.getBoundingClientRect().top }
    return {
      toolbarPos: cs(toolbar)?.position, filtersPos: cs(filters)?.position,
      before, headerH: parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72,
    }
  })()`)
  /* Scroll roda mouse asli di tengah viewport (kontainer scroll ditentukan browser). */
  await S('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 640, y: 400, deltaX: 0, deltaY: 900 })
  await sleep(500)
  const stickyAfter = await evaluate(`(() => {
    const toolbar = document.querySelector('.catalog-toolbar')
    const filters = document.querySelector('.catalog-filters')
    const se = document.scrollingElement
    return {
      toolbar: toolbar?.getBoundingClientRect().top,
      filters: filters?.getBoundingClientRect().top,
      scrollY: se.scrollTop,
      bodyTop: -document.body.getBoundingClientRect().top,
    }
  })()`)
  check('/layanan: catalog-toolbar position sticky', sticky.toolbarPos === 'sticky', sticky.toolbarPos)
  check('/layanan: catalog-filters position sticky', sticky.filtersPos === 'sticky', sticky.filtersPos)
  check('/layanan: toolbar menempel saat scroll', stickyAfter.bodyTop > 500 && Math.abs(stickyAfter.toolbar - sticky.headerH) < 6, JSON.stringify({ sticky, stickyAfter }))
  check('/layanan: filters menempel di bawah toolbar', stickyAfter.filters > stickyAfter.toolbar && stickyAfter.filters - stickyAfter.toolbar < 90, JSON.stringify({ after: stickyAfter }))

  /* ------------------------------- 2. /tentang --------------------------- */
  await setViewport(390, 844, true, '/tentang', '.category-tabs')

  const tabs = await evaluate(`(() => {
    const el = document.querySelector('.category-tabs')
    const cs = getComputedStyle(el)
    const wrap = el.closest('.swipe-wrap')
    const arrows = wrap ? wrap.querySelectorAll('.swipe-arrow').length : 0
    const bar = wrap?.querySelector('.swipe-scrollbar')
    const thumb = bar?.querySelector('.swipe-scrollbar-thumb')
    const before = el.scrollLeft
    el.scrollLeft = 150
    return {
      overflowX: cs.overflowX, flexWrap: cs.flexWrap, touchAction: cs.touchAction,
      scrollable: el.scrollWidth > el.clientWidth, moved: el.scrollLeft > before,
      arrows, hasBar: !!bar, barVisible: bar ? bar.getBoundingClientRect().height > 0 : false,
      thumbW: thumb ? thumb.getBoundingClientRect().width : 0, barW: bar ? bar.getBoundingClientRect().width : 0,
    }
  })()`)
  check('/tentang: category-tabs overflow-x auto', tabs.overflowX === 'auto', tabs.overflowX)
  check('/tentang: category-tabs tanpa wrap', tabs.flexWrap === 'nowrap', tabs.flexWrap)
  check('/tentang: category-tabs touch-action pan-x', /pan-x/.test(tabs.touchAction), tabs.touchAction)
  check('/tentang: category-tabs bisa digeser', tabs.scrollable && tabs.moved, JSON.stringify(tabs))
  check('/tentang: panah kiri/kanan ada', tabs.arrows === 2, String(tabs.arrows))
  check('/tentang: scroll bar terlihat dengan thumb', tabs.hasBar && tabs.barVisible && tabs.thumbW > 0 && tabs.thumbW <= tabs.barW, JSON.stringify(tabs))
  await noOverflow('/tentang 390')

  /* Tilt 3D diuji dengan mouse asli via CDP (React memetakan leave dari pointerout). */
  const catInfo = await evaluate(`(() => {
    const card = document.querySelector('.category-card')
    const tilt = card?.closest('.tilt3d')
    const photo = card?.querySelector('.category-photo')
    const r = tilt?.getBoundingClientRect()
    return {
      hasPhoto: !!photo,
      bgHasUrl: photo ? /url\\(/.test(getComputedStyle(photo).backgroundImage) : false,
      x: r ? r.left + r.width * 0.85 : 0,
      y: r ? r.top + r.height * 0.2 : 0,
    }
  })()`)
  await S('Input.dispatchMouseEvent', { type: 'mouseMoved', x: catInfo.x, y: catInfo.y })
  await sleep(250)
  const tilted = await evaluate(`(() => {
    const t = document.querySelector('.category-card').closest('.tilt3d')
    return { transform: getComputedStyle(t).transform, rx: t.style.getPropertyValue('--t3-rx'), ry: t.style.getPropertyValue('--t3-ry') }
  })()`)
  await S('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 2, y: 2 })
  let reset = tilted
  for (let i = 0; i < 20; i++) {
    await sleep(100)
    reset = await evaluate(`(() => {
      const t = document.querySelector('.category-card').closest('.tilt3d')
      return { transform: getComputedStyle(t).transform, rx: t.style.getPropertyValue('--t3-rx'), ry: t.style.getPropertyValue('--t3-ry') }
    })()`)
    if (reset.rx === '0deg' && reset.ry === '0deg') break
  }
  check('/tentang: category-card punya foto latar', catInfo.hasPhoto && catInfo.bgHasUrl)
  check('/tentang: tilt 3D merespons mouse', tilted.rx !== '0deg' || tilted.ry !== '0deg', JSON.stringify(tilted))
  /* Reset = variabel rotasi kosong/0deg; sisa matrix hanya perspektif (bukan rotasi). */
  const isFlat = (s) => (s.rx === '' || s.rx === '0deg') && (s.ry === '' || s.ry === '0deg')
  check('/tentang: tilt reset saat pointer keluar', isFlat(reset), JSON.stringify(reset))

  const faq = await evaluate(`(async () => {
    const items = [...document.querySelectorAll('.faq-item')]
    const openCount = items.filter(i => i.classList.contains('is-open')).length
    const first = items[0]
    const subsVisible = first ? first.querySelectorAll('.faq-sub-btn').length : 0
    // Buka item kedua → item pertama harus tertutup (eksklusif).
    items[1]?.querySelector('.faq-btn')?.click()
    await new Promise(r => setTimeout(r, 450))
    const afterOpen = [...document.querySelectorAll('.faq-item')].map(i => i.classList.contains('is-open'))
    // Sub-pertanyaan pada item terbuka.
    const openItem = document.querySelector('.faq-item.is-open')
    const subBtn = openItem?.querySelector('.faq-sub-btn')
    subBtn?.click()
    await new Promise(r => setTimeout(r, 350))
    const subA = openItem?.querySelector('.faq-sub-a')
    return {
      count: items.length, openInitially: openCount, subsVisible,
      afterOpen, exclusive: afterOpen.filter(Boolean).length === 1,
      subText: subA?.textContent?.trim() ?? '',
      subHeight: subA ? subA.getBoundingClientRect().height : 0,
    }
  })()`)
  check('/tentang: FAQ berisi 10 pertanyaan', faq.count === 10, String(faq.count))
  check('/tentang: satu pertanyaan terbuka di awal', faq.openInitially === 1, String(faq.openInitially))
  check('/tentang: FAQ eksklusif (satu-terbuka)', faq.exclusive, JSON.stringify(faq.afterOpen))
  check('/tentang: sub-pertanyaan tampil & teranimasi', faq.subsVisible >= 2 && faq.subHeight > 0 && faq.subText.length > 0, JSON.stringify({ subs: faq.subsVisible, h: faq.subHeight }))

  const textFx = await evaluate(`(() => {
    const magnet = document.querySelectorAll('.hm-word').length
    const tilt = document.querySelectorAll('.tilt3d').length
    const faqBtn = document.querySelector('.faq-btn .hover-magnet-text')
    return { magnet, tilt, faqBtn: !!faqBtn }
  })()`)
  check('/tentang: animasi teks magnetik terpasang', textFx.magnet > 10, String(textFx.magnet))
  check('/tentang: kartu 3D terpasang (kategori + workflow)', textFx.tilt >= 8, String(textFx.tilt))

  await setViewport(1280, 720, false, '/tentang', '.category-tabs')
  await noOverflow('/tentang 1280')
} finally {
  ws.close()
  chrome.kill()
}

console.log(fail === 0 ? `\nPutaran 25: semua ${pass} pemeriksaan lulus.` : `\n${fail} gagal, ${pass} lulus.`)
process.exit(fail === 0 ? 0 : 1)
