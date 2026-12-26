/**
 * Parser balasan bot menjadi blok pesan kaya (subset Markdown aman).
 *
 * Didukung:
 *  - **bold** dan __bold__
 *  - list dengan penanda "- ", "* ", atau "1. "
 *  - tabel pipa: | Kolom | Kolom |  + baris pemisah |---|
 *  - card ringkasan: blok berpagar ```card ... ``` dengan "Judul: ..." dan
 *    pasangan "Label: nilai" (langkah/syarat/estimasi)
 *  - tag <Elicitation ...> / <ElicitationsGroup ...> dari model: diubah menjadi
 *    blok tombol interaktif. Tag sisa tanpa isi dibuang agar tidak pernah
 *    tampil sebagai teks mentah di bubble balasan.
 */

export type ElicitAction = { kind: 'ask'; prompt: string } | { kind: 'link'; href: string }
export interface ElicitOption {
  label: string
  action: ElicitAction
}

export type Block =
  | { kind: 'p'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'card'; title: string; rows: { label: string; value: string }[] }
  | { kind: 'elicitation'; label: string; message: string; options: ElicitOption[] }

const LIST_RE = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/
const TABLE_SEP_RE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/

const GROUP_RE = /<ElicitationsGroup\b([^>]*)>([\s\S]*?)<\/ElicitationsGroup\s*>/gi
const ELICIT_RE = /<Elicitation\b([^>]*?)(?:\/>|>([\s\S]*?)<\/Elicitation\s*>)/gi

/** Semua tag Elicitation mentah (termasuk yang tidak berpasangan) → hilang. */
export function stripElicitationTags(text: string): string {
  return text
    .replace(/<\/?ElicitationsGroup\b[^>]*>/gi, '')
    .replace(/<\/?Elicitation\b[^>]*>/gi, '')
}

const splitRow = (line: string) =>
  line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim())

const attrs = (src: string): Record<string, string> => {
  const out: Record<string, string> = {}
  for (const m of src.matchAll(/([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    out[m[1].toLowerCase()] = m[2] ?? m[3] ?? ''
  }
  return out
}

/** Atribut tag → tombol. href = tautan, question/options = pertanyaan lanjutan. */
const optionsFrom = (a: Record<string, string>): ElicitOption[] => {
  const options: ElicitOption[] = []
  const list = a.options ?? a.pilihan
  if (list) {
    for (const raw of list.split('|')) {
      const label = raw.trim()
      if (label) options.push({ label, action: { kind: 'ask', prompt: label } })
    }
  }
  const prompt = a.question ?? a.prompt ?? a.ask
  if (prompt) options.push({ label: a.label ?? prompt, action: { kind: 'ask', prompt } })
  const href = a.href ?? a.link ?? a.url ?? a.to
  if (href) {
    options.push({
      label: a.label ?? (href.startsWith('#') ? 'Lihat bagian' : 'Buka halaman'),
      action: { kind: 'link', href },
    })
  }
  const label = a.label ?? a.title
  if (!options.length && label) options.push({ label, action: { kind: 'ask', prompt: label } })
  return options
}

const TOKEN = (i: number) => `@@e${i}@@`
const TOKEN_RE = /^@@e(\d+)@@$/

export function parseRich(raw: string): Block[] {
  const parked: Block[] = []
  const park = (block: Block) => {
    parked.push(block)
    return `\n${TOKEN(parked.length - 1)}\n`
  }

  let text = raw.replace(/\r\n/g, '\n')

  /* Grup dulu: isinya berisi tag <Elicitation> tunggal. */
  text = text.replace(GROUP_RE, (_match, attrSrc: string, inner: string) => {
    const a = attrs(attrSrc)
    const options: ElicitOption[] = []
    inner.replace(ELICIT_RE, (_m, innerAttrs: string) => {
      options.push(...optionsFrom(attrs(innerAttrs)))
      return ''
    })
    const message = a.message ?? a.title ?? stripElicitationTags(inner).trim()
    if (!options.length) return ''
    return park({ kind: 'elicitation', label: a.label ?? '', message, options })
  })

  text = text.replace(ELICIT_RE, (_match, attrSrc: string) => {
    const a = attrs(attrSrc)
    const options = optionsFrom(a)
    if (!options.length) return ''
    return park({ kind: 'elicitation', label: a.label ?? '', message: a.message ?? '', options })
  })

  const lines = text.split('\n')
  const blocks: Block[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    // --- tombol Elicitation yang sudah diparkir
    const token = line.trim().match(TOKEN_RE)
    if (token) {
      blocks.push(parked[Number(token[1])])
      i++
      continue
    }

    // --- card block: ```card ... ```
    const fence = line.match(/^\s*```(\w*)\s*$/)
    if (fence && fence[1] === 'card') {
      const body: string[] = []
      i++
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        body.push(lines[i])
        i++
      }
      i++ // lewati penutup
      let title = ''
      const rows: { label: string; value: string }[] = []
      for (const row of body) {
        const trimmed = row.trim()
        if (!trimmed) continue
        const colon = trimmed.indexOf(':')
        if (colon === -1) {
          if (!title) title = trimmed
          continue
        }
        const label = trimmed.slice(0, colon).trim()
        const value = trimmed.slice(colon + 1).trim()
        if (!title && label.toLowerCase() === 'judul') {
          title = value
          continue
        }
        if (value) rows.push({ label, value })
      }
      blocks.push({ kind: 'card', title: title || 'Ringkasan', rows })
      continue
    }

    // --- tabel pipa
    if (line.includes('|') && i + 1 < lines.length && TABLE_SEP_RE.test(lines[i + 1])) {
      const head = splitRow(line)
      const rows: string[][] = []
      i += 2
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(splitRow(lines[i]))
        i++
      }
      blocks.push({ kind: 'table', head, rows })
      continue
    }

    // --- list
    if (LIST_RE.test(line)) {
      const items: string[] = []
      while (i < lines.length && LIST_RE.test(lines[i])) {
        items.push(lines[i].match(LIST_RE)![1])
        i++
      }
      blocks.push({ kind: 'list', items })
      continue
    }

    // --- paragraf (gabungkan baris berurutan)
    if (line.trim()) {
      const para: string[] = [line]
      i++
      while (
        i < lines.length &&
        lines[i].trim() &&
        !TOKEN_RE.test(lines[i].trim()) &&
        !LIST_RE.test(lines[i]) &&
        !/^\s*```/.test(lines[i]) &&
        !(lines[i].includes('|') && i + 1 < lines.length && TABLE_SEP_RE.test(lines[i + 1]))
      ) {
        para.push(lines[i])
        i++
      }
      blocks.push({ kind: 'p', text: para.join(' ') })
      continue
    }

    i++
  }

  /* Sanitasi akhir: tidak boleh ada tag mentah tersisa di teks mana pun. */
  return blocks
    .map((block): Block => {
      if (block.kind === 'p') return { ...block, text: stripElicitationTags(block.text) }
      if (block.kind === 'list') return { ...block, items: block.items.map(stripElicitationTags) }
      if (block.kind === 'table')
        return {
          ...block,
          head: block.head.map(stripElicitationTags),
          rows: block.rows.map((row) => row.map(stripElicitationTags)),
        }
      if (block.kind === 'card')
        return {
          ...block,
          title: stripElicitationTags(block.title),
          rows: block.rows.map((row) => ({
            label: stripElicitationTags(row.label),
            value: stripElicitationTags(row.value),
          })),
        }
      return block
    })
    .filter((block) => block.kind !== 'p' || block.text.trim())
}
