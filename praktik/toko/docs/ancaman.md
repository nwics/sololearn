# Threat model toko-api

```text
internet --HTTPS--> Caddy --HTTP--> toko-api --SQL--> Postgres
GitHub Actions --push image--> registry --pull--> server
```

| Ancaman | STRIDE | Dampak | Peluang | Penanganan |
| --- | --- | --- | --- | --- |
| Masukan mengubah kueri SQL | Tampering | Tinggi | Sedang | Kueri berparameter, SAST |
| Stok dijual dua kali saat pesanan bersamaan | Tampering | Sedang | Tinggi | `UPDATE` bersyarat dalam satu perintah, tes |
| `/metrics` terbaca publik | Information disclosure | Rendah | Tinggi | Diblokir di Caddy |
| Kata sandi basis data bocor lewat Git | Information disclosure | Tinggi | Sedang | Vault, gitleaks di pre-commit dan CI |
| Banjir permintaan | Denial of service | Sedang | Sedang | Belum ditangani: belum ada pembatasan laju |
| Image diganti di registry | Tampering | Tinggi | Rendah | Tanda tangan cosign, rilis berdasarkan digest |
| Container dibobol lalu mengambil alih host | Elevation of privilege | Tinggi | Rendah | Bukan root, hanya-baca, tanpa capability |
| Siapa pun bisa membuat pesanan | Spoofing | Tinggi | Tinggi | Belum ditangani: belum ada login |
