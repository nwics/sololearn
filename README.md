# Titian

Website belajar DevOps, TOEFL, dan komunikasi bahasa Inggris, dalam bahasa Indonesia.
Backend Java 17 (Spring Boot), frontend TypeScript/TSX (React, Vite).

## Menjalankan

Satu JAR berisi API dan UI. Frontend harus dibangun lebih dulu, karena hasilnya masuk ke dalam JAR:

```sh
(cd frontend && npm ci && npm run build) && (cd backend && mvn package) && java -jar backend/target/titian.jar
```

Buka http://localhost:8080.

Saat mengembangkan, jalankan keduanya terpisah, lalu buka http://localhost:5173:

```sh
cd backend && mvn spring-boot:run
cd frontend && npm run dev
```

## Test

```sh
cd backend && mvn test
cd frontend && npm test
```

## Menambah materi

Edit `backend/src/main/resources/content/*.json`. `answer` adalah indeks pilihan mulai dari 0. Tiap materi punya 3 sampai 10 soal dengan 4 pilihan; `mvn test` memeriksanya.

Soal TOEFL juga wajib punya `notes`, yaitu alasan tiap pilihan salah dengan `null` di posisi kuncinya. Pengecualiannya soal Written Expression: tandai empat bagiannya dengan `[kurung siku]` di `prompt`, lalu tulis pilihan `A: ...` sampai `D: ...` dengan teks yang sama. Soal ditulis sendiri; jangan menyalin soal resmi ETS.

Paket lengkap disusun dari `bank.json`. Tiap `pool` mengambil `take` kelompok soal, dan jumlah kelompoknya harus kelipatan `take`. Di sana soal boleh memakai pola: `{x}` diisi dari `vars`, dan nilai `"a|b"` dipakai bersama sebagai `{x}` dan `{x2}`. Untuk menambah teks Reading, tambahkan 5 sekaligus.

Pertanyaan interview ada di `interview.json`: 3 `points` per soal, masing-masing dengan `keywords` (huruf kecil) dan `probe`. Kata kunci tidak boleh muncul di pertanyaannya sendiri, dan contoh jawaban harus memenuhi ketiga poin; `mvn test` memeriksanya. Jaga jumlah tiap bidang tetap kelipatan 6.

Materi DevOps juga wajib punya `module` (judul kelompok) dan `sources` (`name`, `topic`, `url`). Topiknya mengikuti KodeKloud, Linux Foundation Training, OWASP DevSecOps Guideline, devops-resources, DevSecOps Induction dari WA Cyber Security Unit, dan roadmap.sh. Tulis dengan kalimat sendiri; jangan menyalin isinya.

### Materi praktik

Praktik di jalur DevOps memakai proyek sungguhan di [praktik/toko](praktik/toko). Bagian materi yang punya `"files": ["compose.yaml"]` mengambil isinya dari sana saat build, jadi ubah proyeknya, bukan JSON-nya. Path yang tidak ada menggagalkan `mvn test`. Pengecualiannya `.gitignore`, yang ditulis langsung di materi karena Maven tidak memasukkannya ke JAR.

Perekaman suara butuh Chrome atau Edge, dan HTTPS bila tidak dibuka lewat localhost.

Keputusan desain ada di [docs/design.md](docs/design.md).

## Skill Claude Code

`.claude/skills` berisi salinan [ponytail](https://github.com/DietrichGebert/ponytail) (MIT), [unslop](https://github.com/heydamir/unslop) oleh Damir Sokolovsky (CC BY 4.0), dan claude-automation-recommender dari plugin [claude-code-setup](https://github.com/anthropics/claude-plugins-official) (Apache 2.0). Plugin [egm](https://github.com/google/elephant-goldfish-model) diaktifkan lewat `.claude/settings.json`.

Hook di `.claude/settings.json` memeriksa tipe setiap kali Claude mengedit file `.ts` atau `.tsx` di `frontend/` (butuh `jq` dan `npm ci`). `.mcp.json` menyediakan Playwright (butuh Google Chrome) dan context7.
