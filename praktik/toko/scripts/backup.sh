#!/usr/bin/env bash
# Backup basis data, lalu buktikan bisa dipulihkan ke database sementara.
set -euo pipefail

cd "$(dirname "$0")/.."
mkdir -p backup
berkas="backup/toko-$(date +%Y%m%d-%H%M%S).dump"
db() { docker compose exec -T db "$@"; }

umask 077
db pg_dump -U toko -Fc toko > "$berkas.sebagian"

db dropdb -U toko --if-exists --force uji_pulih
db createdb -U toko uji_pulih
db pg_restore -U toko -d uji_pulih --exit-on-error < "$berkas.sebagian"
jumlah="$(db psql -U toko -d uji_pulih -tAc 'SELECT count(*) FROM produk')"
db dropdb -U toko uji_pulih
[[ "$jumlah" -gt 0 ]] || { echo "GAGAL: hasil pemulihan kosong" >&2; exit 1; }

mv "$berkas.sebagian" "$berkas"
find backup -name 'toko-*.dump' -mtime +7 -delete
echo "OK: $berkas, $jumlah produk berhasil dipulihkan"
