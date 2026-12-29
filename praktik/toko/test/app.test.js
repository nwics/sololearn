import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { buatApp } from '../src/app.js'
import { buatDb } from '../src/db.js'

const db = buatDb()
const server = buatApp({ db, log: () => {} })
let url, idTerakhir

before(async () => {
  await new Promise((siap) => server.listen(0, siap))
  url = `http://localhost:${server.address().port}`
  const { rows } = await db.query("INSERT INTO produk (nama, harga, stok) VALUES ('Barang uji', 1000, 1) RETURNING id")
  idTerakhir = rows[0].id
})

after(async () => {
  await db.query('DELETE FROM pesanan WHERE produk_id = $1', [idTerakhir])
  await db.query('DELETE FROM produk WHERE id = $1', [idTerakhir])
  server.close()
  await db.end()
})

const pesan = (body) => fetch(`${url}/pesanan`, { method: 'POST', body: JSON.stringify(body) })

test('siap menerima lalu lintas', async () => {
  assert.equal((await fetch(`${url}/readyz`)).status, 200)
})

test('menolak masukan yang salah', async () => {
  for (const body of [null, {}, { produkId: 1 }, { produkId: 1, jumlah: 0 }, { produkId: '1', jumlah: 1 }]) {
    assert.equal((await pesan(body)).status, 400)
  }
})

test('stok terakhir hanya terjual sekali walaupun dipesan bersamaan', async () => {
  const hasil = await Promise.all(Array.from({ length: 8 }, () => pesan({ produkId: idTerakhir, jumlah: 1 })))
  const status = hasil.map((r) => r.status).sort()
  assert.deepEqual(status, [201, 409, 409, 409, 409, 409, 409, 409])
})

test('metrik tidak memuat path mentah', async () => {
  await fetch(`${url}/acak-12345`)
  const teks = await (await fetch(`${url}/metrics`)).text()
  assert.match(teks, /route="lainnya",status="404"/)
  assert.doesNotMatch(teks, /acak-12345/)
})
