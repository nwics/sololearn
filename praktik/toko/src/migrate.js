import { readdir, readFile } from 'node:fs/promises'
import pg from 'pg'

const folder = new URL('../migrations/', import.meta.url)
const db = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 })
await db.connect()

try {
  // Beberapa replika bisa start bersamaan. Kunci ini membuat mereka bergantian.
  await db.query('SELECT pg_advisory_lock(4217)')
  await db.query('CREATE TABLE IF NOT EXISTS migrasi (nama text PRIMARY KEY, waktu timestamptz DEFAULT now())')
  const { rows } = await db.query('SELECT nama FROM migrasi')
  const sudah = new Set(rows.map((r) => r.nama))

  for (const nama of (await readdir(folder)).filter((f) => f.endsWith('.sql')).sort()) {
    if (sudah.has(nama)) continue
    const sql = await readFile(new URL(nama, folder), 'utf8')
    await db.query('BEGIN')
    await db.query(sql)
    await db.query('INSERT INTO migrasi (nama) VALUES ($1)', [nama])
    await db.query('COMMIT')
    console.log(`migrasi ${nama} selesai`)
  }
} finally {
  await db.end()
}
