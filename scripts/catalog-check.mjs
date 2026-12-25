/**
 * Cek /layanan dan /artikel via Chrome DevTools Protocol headless.
 * Verifikasi:
 *  - /layanan: toolbar katalog sticky top:0, tidak ada gap di atasnya
 *  - /layanan: saat pencarian aktif, rail unggulan + head katalog tersembunyi
 *  - /artikel: hero memakai PublicHero (kelas .public-hero)
 *  - tidak ada route /tentang di navigasi publik
 *
 * Pakai: node scripts/catalog-check.mjs [baseUrl]
 */
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BASE = process.argv[2] ?? 'http://127.0.0.1:1234'
const CHROME = process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const PORT = 9226
const WIDTH = 1280
const HEIGHT = 900
const OUT = mkdtempSync(join(tmpdir(), 'roh-cat-'))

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
  await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false }, sessionId)

  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId)
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception?.description ?? ''))
    return r.result.value
  }

  const goto = async (path, readySel = '#root > *') => {
    await send('Page.navigate', { url: BASE + path }, sessionId)
    for (let i = 0; i < 120; i++) {
      await sleep(250)
      const ok = await evaluate(`document.readyState === 'complete' && Boolean(document.querySelector(${JSON.stringify(readySel)}))`)
      if (ok) break
    }
    await sleep(600)
  }

  /* --- /layanan --- */
  await goto('/layanan')
  const toolbar = await evaluate(`(() => {
    const el = document.querySelector('.catalog-toolbar')
    if (!el) return { found: false }
    const cs = getComputedStyle(el)
    const r = el.getBoundingClientRect()
    const header = document.querySelector('.site-header')
    return {
      found: true,
      position: cs.position,
      top: cs.top,
      zIndex: cs.zIndex,
      gapAbove: header ? Math.round(r.top - header.getBoundingClientRect().bottom) : null,
    }
  })()`)
  check('.catalog-toolbar ada', toolbar.found, JSON.stringify(toolbar))
  check('toolbar position sticky', toolbar.position === 'sticky', `position=${toolbar.position}`)
  check('toolbar top 0px (tanpa gap)', toolbar.top === '0px', `top=${toolbar.top}, gap=${toolbar.gapAbove}px`)

  const railVisibleBefore = await evaluate(`(() => {
    const el = document.querySelector('.featured-rail-wrap')
    return el ? getComputedStyle(el).display !== 'none' : 'no-rail'
  })()`)
  check('rail unggulan tampil sebelum cari', railVisibleBefore === true, `display!=none=${railVisibleBefore}`)

  /* Ketik pencarian → pencarian aktif */
  const typed = await evaluate(`(async () => {
    const input = document.querySelector('.catalog-toolbar input[type="search"], .catalog-toolbar input')
    if (!input) return { ok: false, why: 'no input' }
    input.focus()
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set
    setter.call(input, 'cerai')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await new Promise((r) => setTimeout(r, 700))
    const sec = document.querySelector('#katalog')
    const rail = document.querySelector('.featured-rail-wrap')
    const head = document.querySelector('.catalog-head')
    return {
      ok: true,
      isSearching: sec ? sec.classList.contains('is-searching') : null,
      railHidden: rail ? getComputedStyle(rail).display === 'none' : 'no-rail',
      headHidden: head ? getComputedStyle(head).display === 'none' : 'no-head',
    }
  })()`)
  check('section katalog dapat kelas is-searching', typed.isSearching === true, JSON.stringify(typed))
  check('rail unggulan tersembunyi saat cari', typed.railHidden === true, `railHidden=${typed.railHidden}`)
  check('head katalog tersembunyi saat cari', typed.headHidden === true, `headHidden=${typed.headHidden}`)

  /* --- /artikel --- */
  await goto('/artikel')
  const hero = await evaluate(`(() => {
    const ph = document.querySelector('.public-hero')
    const old = document.querySelector('.page-hero')
    return {
      publicHero: Boolean(ph),
      oldHero: Boolean(old),
      bg: ph ? getComputedStyle(ph).backgroundColor : null,
    }
  })()`)
  check('/artikel memakai PublicHero', hero.publicHero === true, JSON.stringify(hero))
  check('/artikel tanpa .page-hero lama', hero.oldHero === false, `oldHero=${hero.oldHero}`)

  /* --- /tentang redirect --- */
  await goto('/tentang')
  const tentang = await evaluate(`({ path: location.pathname, hasTentangLink: [...document.querySelectorAll('a[href*="tentang"]')].length })`)
  check('/tentang redirect ke /', tentang.path === '/', `path=${tentang.path}`)
  check('tidak ada tautan /tentang', tentang.hasTentangLink === 0, `count=${tentang.hasTentangLink}`)

  const failed = results.filter((r) => !r.pass)
  console.log(`\n${results.length - failed.length}/${results.length} lulus`)
  process.exitCode = failed.length ? 1 : 0
} catch (err) {
  console.error('ERROR:', err.message)
  process.exitCode = 2
} finally {
  try {
    ws?.close()
  } catch {
    /* abaikan */
  }
  chrome.kill()
}
