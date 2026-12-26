import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowUp,
  Bot,
  Check,
  Copy,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react'
import {
  askAi,
  clearHistory,
  isAiConfigured,
  loadAiConfig,
  loadHistory,
  localAnswer,
  saveHistory,
  type AiConfig,
  type ChatMessage,
} from '../lib/aiClient'
import { logChat } from '../lib/monitorData'
import { play } from '../lib/sound'
import { RichMessage } from './RichMessage'

type Entry = ChatMessage & { id: string; source?: 'proxy' | 'direct' | 'local'; fallback?: boolean }

const greeting: Entry = {
  id: 'greet',
  role: 'assistant',
  content:
    'Selamat datang di SapaHukum. Saya dapat membantu soal katalog layanan, langkah awal konsultasi, ' +
    'syarat dokumen, dan pemantauan progres perkara.\n\n' +
    '- **Katalog layanan** & estimasi durasi\n' +
    '- **Langkah konsultasi** awal\n' +
    '- **Syarat dokumen** yang biasanya disiapkan\n\n' +
    '```card\nJudul: Ringkasan jalur cepat\nLangkah: Pilih layanan yang relevan\nSyarat: Identitas + dokumen terkait\nEstimasi: 1–3 hari kerja untuk tinjauan awal\n```\n\n' +
    'Apa yang ingin Anda ketahui?',
  source: 'local',
}

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

/** Salin teks: Clipboard API, fallback textarea + execCommand (browser tanpa izin). */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    /* lanjut ke fallback */
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.cssText = 'position:fixed;top:-1000px;opacity:0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch {
    return false
  }
}

const sourceLabel = (entry: Entry) => {
  if (entry.source === 'proxy') return entry.fallback ? 'Gemini Chat · fallback' : 'Gemini Chat'
  if (entry.source === 'direct') return 'Model pilihan admin'
  return 'Panduan internal'
}

export default function FloatingAiAssistant() {
  const reduce = useReducedMotion()
  const [open, setOpen] = useState(false)
  const [entries, setEntries] = useState<Entry[]>(() => {
    const history = loadHistory()
    return history.length
      ? history.map((m) => ({ ...m, id: uid() }))
      : [greeting]
  })
  const [draft, setDraft] = useState('')
  const [pending, setPending] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [config] = useState<AiConfig>(() => loadAiConfig())

  const scrollerRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const copyTimer = useRef<number | null>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  useEffect(() => {
    const box = scrollerRef.current
    // Jangan auto-scroll saat panel baru dibuka (baru 1 pesan sapaan) — biar tidak terpotong.
    if (!box || entries.length < 2) return
    box.scrollTo({ top: box.scrollHeight, behavior: reduce ? 'auto' : 'smooth' })
  }, [entries, pending, reduce])

  useEffect(() => {
    if (entries.length <= 1 && entries[0]?.id === 'greet') return
    saveHistory(entries.map(({ role, content }) => ({ role, content })))
  }, [entries])

  useEffect(() => () => abortRef.current?.abort(), [])
  useEffect(() => () => {
    if (copyTimer.current) window.clearTimeout(copyTimer.current)
  }, [])

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim()
      if (!text || pending) return
      play('send')
      setDraft('')
      const nextEntries: Entry[] = [...entries, { id: uid(), role: 'user', content: text }]
      setEntries(nextEntries)
      setPending(true)

      const controller = new AbortController()
      abortRef.current = controller
      try {
        const history: ChatMessage[] = nextEntries
          .slice(-8)
          .map((entry): ChatMessage => ({ role: entry.role, content: entry.content }))
        const reply = await askAi(config, history, controller.signal)
        setEntries((prev) => [
          ...prev,
          { id: uid(), role: 'assistant', content: reply.text, source: reply.source, fallback: reply.fallback },
        ])
        void logChat({
          question: text,
          provider: reply.source === 'proxy' ? (reply.fallback ? 'chatgpt_3' : 'gemini_chat') : reply.source,
          isFallback: Boolean(reply.fallback),
          latencyMs: reply.latencyMs ?? null,
        })
        play(reply.source === 'local' ? 'toast' : 'receive')
      } catch {
        setEntries((prev) => [
          ...prev,
          {
            id: uid(),
            role: 'assistant',
            content: `Koneksi ke layanan AI belum berhasil. Jawaban dari panduan internal: ${localAnswer(text)}`,
            source: 'local',
          },
        ])
        play('toast')
      } finally {
        setPending(false)
        abortRef.current = null
      }
    },
    [config, entries, pending],
  )

  const copy = async (entry: Entry) => {
    const done = await copyText(entry.content)
    if (!done) return
    setCopiedId(entry.id)
    play('success')
    if (copyTimer.current) window.clearTimeout(copyTimer.current)
    copyTimer.current = window.setTimeout(() => setCopiedId(null), 1600)
  }

  const resetChat = () => {
    abortRef.current?.abort()
    setEntries([greeting])
    clearHistory()
    setPending(false)
    play('swap')
  }

  return (
    <>
      <div className={`ai-launcher${open ? ' is-open' : ''}`}>
        <AnimatePresence>
          {!open ? (
            <motion.span
              className="ai-launcher-tip"
              initial={reduce ? false : { opacity: 0, x: 6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? undefined : { opacity: 0, x: 6 }}
              transition={{ duration: 0.2 }}
            >
              Tanya CS AI
            </motion.span>
          ) : null}
        </AnimatePresence>
        <motion.button
          type="button"
          className="ai-launcher-btn"
          aria-label={open ? 'Tutup CS AI' : 'Buka CS AI'}
          aria-expanded={open}
          onClick={() => {
            setOpen((v) => !v)
            play(open ? 'close' : 'open')
          }}
          whileHover={reduce ? undefined : { scale: 1.05 }}
          whileTap={reduce ? undefined : { scale: 0.96 }}
        >
          {open ? <X size={22} aria-hidden="true" /> : <MessageCircle size={22} aria-hidden="true" />}
          {!open && !reduce ? <span className="ai-launcher-pulse" aria-hidden="true" /> : null}
        </motion.button>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.section
            className="ai-panel"
            role="dialog"
            aria-modal="false"
            aria-labelledby="ai-panel-title"
            initial={reduce ? false : { opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? undefined : { opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.26, ease: [0.2, 0.6, 0.25, 1] }}
          >
            <header className="ai-panel-head">
              <span className="ai-panel-mark" aria-hidden="true">
                <Bot size={18} />
              </span>
              <div className="ai-panel-title">
                <h2 id="ai-panel-title">CS AI SapaHukum</h2>
                <span>
                  {isAiConfigured(config)
                    ? `Model: ${config.model}`
                    : import.meta.env.DEV
                      ? 'Gemini Chat · fallback GPT-3'
                      : 'Panduan internal'}
                </span>
              </div>
              <button
                type="button"
                className="btn-icon ai-panel-icon"
                aria-label="Tutup panel CS AI"
                onClick={() => {
                  setOpen(false)
                  play('close')
                }}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>

            <div className="ai-thread" ref={scrollerRef}>
              {entries.map((entry) => (
                <motion.div
                  key={entry.id}
                  className={`ai-bubble ai-bubble-${entry.role}`}
                  initial={reduce ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                >
                  {entry.role === 'assistant' ? (
                    <span className="ai-bubble-mark" aria-hidden="true">
                      <Sparkles size={13} />
                    </span>
                  ) : null}
                  <div className="ai-bubble-body">
                    {entry.role === 'assistant' ? (
                      <RichMessage text={entry.content} onAsk={(prompt) => void send(prompt)} />
                    ) : (
                      <p>{entry.content}</p>
                    )}
                    {entry.role === 'assistant' ? (
                      <div className="ai-bubble-tools">
                        <span className="ai-bubble-source">{sourceLabel(entry)}</span>
                        <button
                          type="button"
                          className="ai-bubble-copy"
                          aria-label={copiedId === entry.id ? 'Jawaban tersalin' : 'Salin jawaban'}
                          onClick={() => void copy(entry)}
                        >
                          {copiedId === entry.id ? (
                            <Check size={12} aria-hidden="true" />
                          ) : (
                            <Copy size={12} aria-hidden="true" />
                          )}
                          {copiedId === entry.id ? 'Tersalin' : 'Salin'}
                        </button>
                      </div>
                    ) : null}
                  </div>
                </motion.div>
              ))}
              {pending ? (
                <div className="ai-bubble ai-bubble-assistant ai-bubble-typing" aria-live="polite">
                  <span className="ai-bubble-mark" aria-hidden="true">
                    <Sparkles size={13} />
                  </span>
                  <span className="ai-typing" aria-label="Asisten sedang menulis">
                    <i />
                    <i />
                    <i />
                  </span>
                </div>
              ) : null}
            </div>

            <form
              className="ai-composer"
              onSubmit={(e) => {
                e.preventDefault()
                void send(draft)
              }}
            >
              <label className="visually-hidden" htmlFor="ai-input">
                Tulis pertanyaan untuk CS AI
              </label>
              <input
                id="ai-input"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Tulis pertanyaan Anda…"
                autoComplete="off"
              />
              <button
                type="button"
                className="btn-icon ai-composer-clear"
                aria-label="Bersihkan percakapan"
                onClick={resetChat}
              >
                <RotateCcw size={15} aria-hidden="true" />
              </button>
              <button
                type="submit"
                className="btn btn-cta ai-composer-send"
                aria-label="Kirim pertanyaan"
                disabled={pending || !draft.trim()}
              >
                {pending ? (
                  <ArrowUp size={16} aria-hidden="true" />
                ) : (
                  <Send size={16} aria-hidden="true" />
                )}
              </button>
            </form>
          </motion.section>
        ) : null}
      </AnimatePresence>
    </>
  )
}
