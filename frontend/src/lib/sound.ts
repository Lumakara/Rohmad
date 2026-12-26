/**
 * Sound engine sintetis berbasis Web Audio API.
 * Tanpa file audio: setiap SFX dibuat dari oscillator + gain envelope.
 * Autoplay policy browser: AudioContext baru dibuat/di-resume setelah
 * interaksi pertama pengguna (lihat `unlock()`).
 */

type Sfx = 'click' | 'hover' | 'swap' | 'tab' | 'open' | 'close' | 'toast' | 'success' | 'send' | 'receive'

const MUTE_KEY = 'sapahukum:sound:muted'
const VOLUME_KEY = 'sapahukum:sound:volume'

let ctx: AudioContext | null = null
let master: GainNode | null = null
let ambient: { osc: OscillatorNode; gain: GainNode } | null = null

let muted = readMuted()
let volume = readVolume()

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1'
  } catch {
    return false
  }
}

function readVolume(): number {
  try {
    const raw = localStorage.getItem(VOLUME_KEY)
    if (raw == null) return 0.5
    const n = Number(raw)
    return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.5
  } catch {
    return 0.5
  }
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : volume * 0.35
    master.connect(ctx.destination)
  }
  return ctx
}

/** Panggil sekali pada interaksi pertama untuk membuka AudioContext. */
export function unlock(): void {
  const ac = audio()
  if (!ac) return
  if (ac.state === 'suspended') void ac.resume()
}

interface ToneSpec {
  freq: number
  to?: number
  type?: OscillatorType
  dur?: number
  gain?: number
  delay?: number
}

function tone({ freq, to, type = 'sine', dur = 0.12, gain = 0.5, delay = 0 }: ToneSpec): void {
  const ac = ctx
  if (!ac || !master || muted) return
  const t0 = ac.currentTime + delay
  const osc = ac.createOscillator()
  const g = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (to && to !== freq) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g)
  g.connect(master)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

/** Bunyikan SFX. No-op bila muted, belum di-unlock, atau reduced-motion. */
export function play(sfx: Sfx): void {
  if (muted || prefersReducedMotion()) return
  const ac = audio()
  if (!ac || ac.state !== 'running') return
  switch (sfx) {
    case 'click':
      tone({ freq: 520, to: 360, type: 'triangle', dur: 0.07, gain: 0.35 })
      break
    case 'hover':
      tone({ freq: 880, type: 'sine', dur: 0.04, gain: 0.12 })
      break
    case 'swap':
      tone({ freq: 300, to: 460, type: 'sine', dur: 0.14, gain: 0.22 })
      break
    case 'tab':
      tone({ freq: 440, to: 560, type: 'triangle', dur: 0.09, gain: 0.25 })
      break
    case 'open':
      tone({ freq: 260, to: 520, type: 'sine', dur: 0.16, gain: 0.25 })
      break
    case 'close':
      tone({ freq: 520, to: 260, type: 'sine', dur: 0.14, gain: 0.22 })
      break
    case 'toast':
      tone({ freq: 660, type: 'sine', dur: 0.08, gain: 0.2 })
      tone({ freq: 880, type: 'sine', dur: 0.1, gain: 0.16, delay: 0.07 })
      break
    case 'success':
      tone({ freq: 523, type: 'triangle', dur: 0.1, gain: 0.25 })
      tone({ freq: 659, type: 'triangle', dur: 0.1, gain: 0.22, delay: 0.09 })
      tone({ freq: 784, type: 'triangle', dur: 0.16, gain: 0.2, delay: 0.18 })
      break
    case 'send':
      tone({ freq: 620, to: 940, type: 'triangle', dur: 0.09, gain: 0.24 })
      break
    case 'receive':
      tone({ freq: 940, to: 620, type: 'sine', dur: 0.12, gain: 0.18 })
      break
  }
}

/** Ambient nada sangat lembut; hanya setelah interaksi (autoplay policy). */
export function startAmbient(): void {
  if (muted || prefersReducedMotion() || ambient) return
  const ac = audio()
  if (!ac || ac.state !== 'running') return
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = 'sine'
  osc.frequency.value = 110
  gain.gain.setValueAtTime(0.0001, ac.currentTime)
  gain.gain.linearRampToValueAtTime(0.012, ac.currentTime + 3)
  osc.connect(gain)
  if (master) gain.connect(master)
  osc.start()
  ambient = { osc, gain }
}

export function stopAmbient(): void {
  if (!ambient || !ctx) return
  const { osc, gain } = ambient
  gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.6)
  osc.stop(ctx.currentTime + 0.7)
  ambient = null
}

export const isMuted = () => muted

export function setMuted(next: boolean): void {
  muted = next
  if (master && ctx) master.gain.value = next ? 0 : volume * 0.35
  if (next) stopAmbient()
  try {
    localStorage.setItem(MUTE_KEY, next ? '1' : '0')
  } catch {
    /* mode privat */
  }
  notify()
}

export const getVolume = () => volume

export function setVolume(next: number): void {
  volume = Math.min(1, Math.max(0, next))
  if (master && ctx && !muted) master.gain.value = volume * 0.35
  try {
    localStorage.setItem(VOLUME_KEY, String(volume))
  } catch {
    /* mode privat */
  }
  notify()
}

/* --- Langganan sederhana agar toggle di UI ikut berubah --- */
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((fn) => fn())

export function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

/** Delegasi global: klik & hover elemen interaktif otomatis berbunyi. */
export function attachGlobalSfx(): () => void {
  const onFirst = () => {
    unlock()
    startAmbient()
    window.removeEventListener('pointerdown', onFirst)
    window.removeEventListener('keydown', onFirst)
  }
  window.addEventListener('pointerdown', onFirst, { once: true })
  window.addEventListener('keydown', onFirst, { once: true })

  const onClick = (e: MouseEvent) => {
    const el = (e.target as HTMLElement | null)?.closest('button, a, [role="tab"], [role="option"], summary, label')
    if (el) play('click')
  }
  let lastHover: Element | null = null
  const onOver = (e: MouseEvent) => {
    const el = (e.target as HTMLElement | null)?.closest('button, a, [role="tab"]')
    if (el && el !== lastHover) {
      lastHover = el
      play('hover')
    }
  }
  document.addEventListener('click', onClick)
  document.addEventListener('mouseover', onOver)

  return () => {
    window.removeEventListener('pointerdown', onFirst)
    window.removeEventListener('keydown', onFirst)
    document.removeEventListener('click', onClick)
    document.removeEventListener('mouseover', onOver)
    stopAmbient()
  }
}
