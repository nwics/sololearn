# Runbook toko-api

Dibuka saat alert menyala. Pulihkan layanan dulu, cari akar masalah belakangan.

## ApiMati

Prometheus tidak bisa menjangkau `/metrics`.

1. `docker compose ps`: apakah `api` berjalan? Lihat kolom status.
2. `docker compose logs api --tail 50`: cari baris terakhir sebelum berhenti.
3. Baru saja rilis? Kembalikan versi sebelumnya lebih dulu.
4. Status `Restarting` dengan kode 137 berarti kehabisan memori.

## BanyakPermintaanGagal

Lebih dari 5% permintaan dibalas 5xx.

1. `docker compose logs api --tail 200 | grep '"level":"error"'`: baca kolom `err`.
2. `timeout exceeded when trying to connect`: pool koneksi habis atau basis data mati.
3. `canceling statement due to statement timeout`: ada kueri yang lambat atau menunggu kunci. Lanjut ke bagian ApiLambat.

## ApiLambat

Persentil 95 di atas 500 ms.

1. Cari kueri yang memblokir:

   ```sh
   docker compose exec db psql -U toko -c "
     SELECT pid, now() - xact_start AS lama, pg_blocking_pids(pid) AS diblokir_oleh, left(query, 60) AS kueri
     FROM pg_stat_activity WHERE state <> 'idle' ORDER BY xact_start"
   ```

2. Hentikan transaksi yang memblokir: `SELECT pg_terminate_backend(<pid>)`. Catat dulu kuerinya untuk postmortem.

## Memulihkan basis data

1. Hentikan penulisan: `docker compose stop web api`
2. Pulihkan ke database baru, jangan menimpa yang lama:

   ```sh
   docker compose exec -T db createdb -U toko toko_pulih
   docker compose exec -T db pg_restore -U toko -d toko_pulih --exit-on-error < backup/<berkas>.dump
   ```

3. Periksa isinya, lalu tukar nama:

   ```sh
   docker compose exec -T db psql -U toko -d postgres \
     -c 'ALTER DATABASE toko RENAME TO toko_rusak' \
     -c 'ALTER DATABASE toko_pulih RENAME TO toko'
   ```

4. `docker compose up -d --no-build --wait web`, lalu `./scripts/smoke.sh`
