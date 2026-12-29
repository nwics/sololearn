import { check, sleep } from 'k6'
import http from 'k6/http'

const URL = __ENV.URL || 'http://localhost:8088'

export const options = {
  stages: [
    { duration: '10s', target: 20 },
    { duration: __ENV.LAMA || '30s', target: 20 },
    { duration: '5s', target: 0 },
  ],
  // Bila ambang ini terlewati, k6 keluar dengan kode bukan nol.
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<300'],
  },
}

export default function () {
  check(http.get(`${URL}/produk`), { 'daftar produk tampil': (r) => r.status === 200 })
  const pesanan = JSON.stringify({ produkId: 1, jumlah: 1 })
  check(http.post(`${URL}/pesanan`, pesanan), { 'pesanan diterima': (r) => r.status === 201 })
  sleep(0.5)
}
