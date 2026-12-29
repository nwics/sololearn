import { buatApp } from './app.js'
import { buatDb } from './db.js'

const db = buatDb()
const server = buatApp({ db })
const port = Number(process.env.PORT ?? 8080)

server.listen(port, () => console.log(JSON.stringify({ level: 'info', pesan: `mendengarkan di port ${port}` })))

// Orkestrator mengirim SIGTERM sebelum mematikan container.
// Selesaikan permintaan yang sedang berjalan, baru keluar.
for (const sinyal of ['SIGTERM', 'SIGINT']) {
  process.once(sinyal, () => {
    server.close(async () => {
      await db.end()
      process.exit(0)
    })
    setTimeout(() => process.exit(1), 10_000).unref()
  })
}
