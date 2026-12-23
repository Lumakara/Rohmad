import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, MessagesSquare } from 'lucide-react'
import { parseRich } from '../lib/richText'
import type { ElicitOption } from '../lib/richText'

/** **bold** / __bold__ → potongan React (tanpa HTML mentah). */
function InlineText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|__[^_]+__)/g)
  return (
    <>
      {parts.map((part, idx) => {
        const bold = /^(\*\*|__).+(\*\*|__)$/.test(part)
        return bold ? <strong key={idx}>{part.slice(2, -2)}</strong> : <span key={idx}>{part}</span>
      })}
    </>
  )
}

const CHIPS = [
  { to: '/layanan', label: 'Lihat layanan' },
  { to: '/profil', label: 'Cek status' },
  { to: '/kontak', label: 'Hubungi kantor' },
]

/**
 * Render balasan bot sebagai pesan kaya: bold, list, tabel responsif, card + chips,
 * dan tombol interaktif dari tag Elicitation (diparse, bukan ditampilkan mentah).
 * `onAsk` mengirim pertanyaan lanjutan dari tombol; tanpa itu tombol non-tautan disembunyikan.
 */
export function RichMessage({ text, onAsk }: { text: string; onAsk?: (prompt: string) => void }) {
  const blocks = parseRich(text)
  const navigate = useNavigate()
  const runOption = (option: ElicitOption) => {
    if (option.action.kind === 'ask') {
      onAsk?.(option.action.prompt)
      return
    }
    const href = option.action.href
    if (/^(https?:|mailto:|tel:)/i.test(href)) {
      window.open(href, '_blank', 'noopener,noreferrer')
      return
    }
    navigate(href.startsWith('/') ? href : `/${href}`)
  }
  return (
    <div className="ai-rich">
      {blocks.map((block, idx) => {
        if (block.kind === 'p') {
          return (
            <p key={idx}>
              <InlineText text={block.text} />
            </p>
          )
        }
        if (block.kind === 'list') {
          return (
            <ul key={idx}>
              {block.items.map((item, j) => (
                <li key={j}>
                  <InlineText text={item} />
                </li>
              ))}
            </ul>
          )
        }
        if (block.kind === 'table') {
          return (
            <div
              className="ai-table-wrap"
              key={idx}
              tabIndex={0}
              role="group"
              aria-label="Tabel jawaban"
            >
              <table>
                <thead>
                  <tr>
                    {block.head.map((cell, j) => (
                      <th key={j} scope="col">
                        {cell}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, r) => (
                    <tr key={r}>
                      {row.map((cell, c) => (
                        <td key={c}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        }
        if (block.kind === 'elicitation') {
          const options = block.options.filter(
            (option) => option.action.kind === 'link' || onAsk,
          )
          if (!options.length) return null
          return (
            <div className="ai-elicit" key={idx}>
              <span className="ai-elicit-head">
                <MessagesSquare size={13} aria-hidden="true" />
                {block.label || 'Pilihan lanjutan'}
              </span>
              {block.message ? <p className="ai-elicit-msg">{block.message}</p> : null}
              <div className="ai-elicit-options">
                {options.map((option, j) => (
                  <button
                    key={j}
                    type="button"
                    className="ai-elicit-btn"
                    onClick={() => runOption(option)}
                  >
                    {option.label}
                    <ArrowRight size={12} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )
        }
        return (
          <div className="ai-card" key={idx}>
            <span className="ai-card-title">{block.title}</span>
            {block.rows.length ? (
              <dl className="ai-card-rows">
                {block.rows.map((row, r) => (
                  <div className="ai-card-row" key={r}>
                    <dt>{row.label}</dt>
                    <dd>{row.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            <div className="ai-chips">
              {CHIPS.map((chip) => (
                <Link key={chip.to} className="ai-chip-link" to={chip.to}>
                  {chip.label} <ArrowRight size={11} aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}
