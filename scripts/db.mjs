#!/usr/bin/env node
/**
 * Jalankan SQL ke Supabase lewat SUPABASE_DB_URL (bukan Management API).
 * Pakai: node scripts/db.mjs "<sql>"        → cetak hasil
 *        node scripts/db.mjs -f file.sql   → jalankan file, cetak hasil
 * Butuh uv + psycopg (di-install on the fly).
 */
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const arg = process.argv[2]
const sql = arg === '-f' ? readFileSync(process.argv[3], 'utf8') : arg
if (!sql) {
  console.error('usage: node scripts/db.mjs "<sql>" | -f <file.sql>')
  process.exit(1)
}

const py = `
import os, sys, json, psycopg
sql = sys.stdin.read()
with psycopg.connect(os.environ['SUPABASE_DB_URL'], connect_timeout=20, autocommit=True) as c:
    cur = c.execute(sql)
    if cur.description:
        cols = [d.name for d in cur.description]
        rows = cur.fetchall()
        print(json.dumps([dict(zip(cols, r)) for r in rows], default=str, indent=1))
    else:
        print('OK rows_affected=%s' % cur.rowcount)
`

const out = execFileSync('uv', ['run', '--quiet', '--with', 'psycopg[binary]', 'python', '-c', py], {
  input: sql,
  env: process.env,
  encoding: 'utf8',
  stdio: ['pipe', 'pipe', 'inherit'],
})
process.stdout.write(out)
