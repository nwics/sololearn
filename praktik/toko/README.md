# toko-api

API toko kecil untuk berlatih DevOps dari laptop sampai Kubernetes. Dipakai oleh materi praktik di Titian.

```sh
cp .env.example .env   # lalu ganti kata sandinya
make up smoke          # butuh Docker dan Docker Compose
```

Buka http://localhost:8088/produk. Matikan dengan `make down`.

| Folder | Isi |
| --- | --- |
| `src`, `migrations`, `test` | Aplikasi Node.js dan tesnya |
| `scripts` | Smoke test dan backup yang langsung diuji pemulihannya |
| `infra/terraform` | Server di AWS. Berbayar bila di-apply |
| `ansible`, `latihan/server` | Penyiapan server, dan server tiruan untuk berlatih |
| `k8s` | Klaster kind, manifest Kustomize, Argo CD |
| `monitoring`, `k6` | Prometheus, Grafana, uji beban |
| `docs` | Runbook, templat postmortem, threat model |

Belum aman untuk toko sungguhan: belum ada login, pembatasan laju, dan basis datanya satu instans.
