/**
 * Cek cepat parser pesan kaya chatbot (tanpa framework).
 *
 * File .mjs agar tidak ikut di-typecheck (tsconfig include: src).
 * Jalankan: npm run check:rich
 */
import assert from 'node:assert/strict'
import { parseRich } from '../frontend/src/lib/richText.ts'

const blocks = parseRich(
  [
    'Halo **IKONA**, ini ringkasan:',
    '',
    '- langkah satu',
    '- langkah dua',
    '',
    '| Tahap | Estimasi |',
    '| --- | --- |',
    '| Konsultasi | 30–60 menit |',
    '| Review berkas | 1–3 hari |',
    '',
    '```card',
    'Judul: Ringkasan',
    'Langkah: Pilih layanan',
    'Estimasi: 1–3 hari',
    '```',
  ].join('\n'),
)

assert.equal(blocks.length, 4, 'paragraf, list, tabel, card')
assert.equal(blocks[0].kind, 'p')
assert.equal(blocks[1].kind, 'list')
assert.equal(blocks[2].kind, 'table')
assert.equal(blocks[3].kind, 'card')
if (blocks[2].kind === 'table') {
  assert.deepEqual(blocks[2].head, ['Tahap', 'Estimasi'])
  assert.equal(blocks[2].rows.length, 2)
}
if (blocks[3].kind === 'card') {
  assert.equal(blocks[3].title, 'Ringkasan')
  assert.equal(blocks[3].rows.length, 2)
}

// Teks polos tetap satu paragraf.
assert.deepEqual(parseRich('Halo saja.'), [{ kind: 'p', text: 'Halo saja.' }])

// Tag Elicitation mentah tidak pernah bocor sebagai teks.
const elicit = parseRich(
  [
    'Halo, ada yang bisa saya bantu?',
    '',
    '<Elicitation label="Konsultasi" question="Ingin mulai konsultasi awal?" />',
    '',
    '<ElicitationsGroup label="Topik" message="Pilih topik yang Anda minati">',
    '<Elicitation label="Warisan" question="Ceritakan soal warisan" />',
    '<Elicitation label="Katalog" href="/layanan" />',
    '</ElicitationsGroup>',
  ].join('\n'),
)
const elicitationBlocks = elicit.filter((b) => b.kind === 'elicitation')
assert.equal(elicitationBlocks.length, 2, 'satu tombol tunggal + satu grup')
const flat = JSON.stringify(elicit)
assert.ok(!/<\/?Elicitations?/i.test(flat), 'tidak ada tag mentah tersisa')
if (elicitationBlocks[0].kind === 'elicitation') {
  assert.equal(elicitationBlocks[0].options[0].action.kind, 'ask')
  assert.equal(elicitationBlocks[0].options[0].action.prompt, 'Ingin mulai konsultasi awal?')
}
if (elicitationBlocks[1].kind === 'elicitation') {
  assert.equal(elicitationBlocks[1].message, 'Pilih topik yang Anda minati')
  assert.equal(elicitationBlocks[1].options.length, 2)
  assert.equal(elicitationBlocks[1].options[1].action.kind, 'link')
}

// Tag tak berpasangan / tanpa atribut tetap dibuang.
const orphan = parseRich('Teks <ElicitationsGroup message="x"> sisa </Elicitation> akhir')
assert.ok(!JSON.stringify(orphan).includes('Elicitation'), `tersisa: ${JSON.stringify(orphan)}`)
assert.equal(orphan[0].kind, 'p')
assert.ok(orphan[0].text.includes('Teks'))

console.log('richText OK')
