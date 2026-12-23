import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const OUT = mkdtempSync(join(tmpdir(), 'dbg-'))
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--remote-debugging-port=9267','--window-size=390,844','--no-first-run','--user-data-dir='+join(OUT,'p'),'about:blank'])
async function fetchJson(url, retries = 40) { for (let i = 0; i < retries; i++) { try { const r = await fetch(url); if (r.ok) return await r.json() } catch {} await sleep(250) } throw new Error('x') }
const version = await fetchJson('http://127.0.0.1:9267/json/version')
const ws = new WebSocket(version.webSocketDebuggerUrl)
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej })
let seq = 0; const pending = new Map()
ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const { resolve, reject } = pending.get(m.id); pending.delete(m.id); m.error ? reject(new Error(m.error.message)) : resolve(m.result) } }
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })) })
const { targetId } = await send('Target.createTarget', { url: 'about:blank' })
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
const S = (m, p) => send(m, p, sessionId)
await S('Page.enable'); await S('Runtime.enable')
await S('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true })
await S('Page.navigate', { url: 'http://127.0.0.1:5173/status' })
await sleep(7000)
const ev = async (expression) => (await S('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value
await ev(`(() => { const input = document.querySelector('#status-code'); const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; setter.call(input, 'SH-0001'); input.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('.status-form button[type=submit]').click() })()`)
await sleep(3000)
const out = await ev(`(async () => {
  document.documentElement.dataset.theme = 'dark'
  await new Promise(r => setTimeout(r, 900))
  const h3 = document.querySelector('.status-result .matter-head h3')
  const chain = []; let n = h3
  while (n && chain.length < 6) { const cs = getComputedStyle(n); chain.push(n.tagName + '.' + (typeof n.className === 'string' ? n.className.split(' ').slice(0,2).join('.') : '') + ' color=' + cs.color + ' bg=' + cs.backgroundColor); n = n.parentElement }
  return { h3Color: getComputedStyle(h3).color, chain }
})()`)
console.log(JSON.stringify(out, null, 1))
ws.close(); chrome.kill()
