#!/usr/bin/env bash
# Memastikan aplikasi yang baru dideploy benar-benar melayani.
set -euo pipefail

url="${1:?Pakai: smoke.sh <url>}"

for _ in $(seq 1 30); do
  if curl -fsS -m 3 -o /dev/null "$url/readyz" 2>/dev/null; then
    siap=ya
    break
  fi
  sleep 1
done
[[ "${siap:-}" == ya ]] || { echo "GAGAL: $url/readyz tidak siap dalam 30 detik" >&2; exit 1; }

jumlah="$(curl -fsS -m 5 "$url/produk" | { grep -o '"id"' || true; } | wc -l)"
[[ "$jumlah" -gt 0 ]] || { echo "GAGAL: daftar produk kosong" >&2; exit 1; }

echo "OK: $url siap, $jumlah produk"
