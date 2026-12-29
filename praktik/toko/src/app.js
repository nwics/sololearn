import http from 'node:http'
import client from 'prom-client'

const SQL_PESAN = `
  WITH ambil AS (
    UPDATE produk SET stok = stok - $2
    WHERE id = $1 AND stok >= $2
    RETURNING id, harga
  )
  INSERT INTO pesanan (produk_id, jumlah, total)
  SELECT id, $2, harga * $2 FROM ambil
  RETURNING id, total`

async function bacaJson(req) {
  let isi = ''
  for await (const potongan of req) {
    isi += potongan
    if (isi.length > 10_000) return null
  }
  try {
    return JSON.parse(isi)
  } catch {
    return null
  }
}

export function buatApp({ db, log = (data) => console.log(JSON.stringify(data)) }) {
  const register = new client.Registry()
  client.collectDefaultMetrics({ register })
  const durasi = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Lama permintaan HTTP',
    labelNames: ['method', 'route', 'status'],
    buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 3, 5],
    registers: [register],
  })

  const rute = {
    // Hidup: prosesnya masih menjawab. Sengaja tidak menyentuh basis data.
    'GET /healthz': async () => [200, { status: 'ok' }],
    // Siap: boleh diberi lalu lintas.
    'GET /readyz': async () => {
      await db.query('SELECT 1')
      return [200, { status: 'siap' }]
    },
    'GET /produk': async () => {
      const { rows } = await db.query('SELECT id, nama, harga, stok FROM produk ORDER BY id')
      return [200, rows]
    },
    'POST /pesanan': async (req) => {
      const data = await bacaJson(req)
      const { produkId, jumlah } = data ?? {}
      if (!Number.isInteger(produkId) || !Number.isInteger(jumlah) || jumlah < 1 || jumlah > 100) {
        return [400, { error: 'produkId dan jumlah (1 sampai 100) wajib berupa bilangan bulat' }]
      }
      const { rows } = await db.query(SQL_PESAN, [produkId, jumlah])
      return rows[0] ? [201, rows[0]] : [409, { error: 'produk tidak ada atau stok kurang' }]
    },
  }

  return http.createServer(async (req, res) => {
    const mulai = performance.now()
    const path = req.url.split('?')[0]

    if (path === '/metrics') {
      res.setHeader('Content-Type', register.contentType)
      return res.end(await register.metrics())
    }

    const kunci = `${req.method} ${path}`
    const tangani = Object.hasOwn(rute, kunci) ? rute[kunci] : null
    let status, isi, err
    try {
      ;[status, isi] = tangani ? await tangani(req) : [404, { error: 'tidak ditemukan' }]
    } catch (e) {
      err = e.message
      ;[status, isi] = [503, { error: 'layanan sedang terganggu' }]
    }
    res.writeHead(status, { 'Content-Type': 'application/json', 'X-Content-Type-Options': 'nosniff' })
    res.end(JSON.stringify(isi))

    // Rute tak dikenal digabung agar jumlah label tidak meledak.
    const route = tangani ? path : 'lainnya'
    const detik = (performance.now() - mulai) / 1000
    durasi.observe({ method: tangani ? req.method : 'lainnya', route, status }, detik)
    if (err || !['/healthz', '/readyz'].includes(path)) {
      log({ level: err ? 'error' : 'info', waktu: new Date().toISOString(), method: req.method, route, status, ms: Math.round(detik * 1000), err })
    }
  })
}
