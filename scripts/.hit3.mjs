import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const OUT = mkdtempSync(join(tmpdir(), 'hit-'))
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--remote-debugging-port=9247','--window-size=1280,720','--no-first-run','--user-data-dir='+join(OUT,'p'),'about:blank'])
async function fetchJson(url, retries = 40) { for (let i = 0; i < retries; i++) { try { const r = await fetch(url); if (r.ok) return await r.json() } catch {} await sleep(250) } throw new Error('x') }
const version = await fetchJson('http://127.0.0.1:9247/json/version')
const ws = new WebSocket(version.webSocketDebuggerUrl)
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej })
let seq = 0; const pending = new Map()
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const { resolve, reject } = pending.get(m.id); pending.delete(m.id); m.error ? reject(new Error(m.error.message)) : resolve(m.result) } }
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })) })
const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
const S = (m, p) => send(m, p, sessionId)
await S('Page.enable'); await S('Runtime.enable')
await S('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false })
await S('Page.navigate', { url: 'http://127.0.0.1:5173/' })
for (const s of [2, 4, 6, 8]) {
  await sleep(2000)
  const r = await S('Runtime.evaluate', { expression: `({ h1: !!document.querySelector('.hero h1'), header: !!document.querySelector('.site-header'), bodyLen: document.body.innerHTML.length, ready: document.readyState })`, returnByValue: true })
  console.log(s + 's', JSON.stringify(r.result.value))
}
const r = await S('Runtime.evaluate', { expression: `(() => {
  const h1 = document.querySelector('.hero h1')
  const r = h1.getBoundingClientRect()
  const hit = document.elementFromPoint(r.left + r.width/2, r.top + r.height/2)
  return { rect: { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }, hit: hit ? hit.tagName + '.' + (typeof hit.className === 'string' ? hit.className.slice(0, 80) : '') : null, closestHero: hit ? !!hit.closest('.hero') : false, vh: innerHeight }
})()`, returnByValue: true })
console.log('HIT', JSON.stringify(r.result.value))
ws.close(); chrome.kill()
