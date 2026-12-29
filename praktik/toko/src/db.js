import pg from 'pg'

export function buatDb(url = process.env.DATABASE_URL) {
  if (!url) throw new Error('DATABASE_URL belum diisi')
  const db = new pg.Pool({
    connectionString: url,
    max: 10,
    connectionTimeoutMillis: 2000,
    statement_timeout: 3000,
  })
  // Tanpa ini, koneksi menganggur yang putus akan mematikan seluruh proses.
  db.on('error', (err) => console.error(JSON.stringify({ level: 'error', pesan: 'koneksi db putus', err: err.message })))
  return db
}
