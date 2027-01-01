# Titian: desain

Status: disetujui untuk dibangun lewat permintaan awal pengguna. Ditinjau oleh reviewer berkonteks bersih (pola Elephant-Goldfish).

## Tujuan

Website belajar berbahasa Indonesia untuk tiga hal: DevOps, tes TOEFL, dan komunikasi bahasa Inggris. Tampilan mengacu ke Dicoding. Stack: Java (backend) dan TSX (frontend).

## Alur pengguna

1. Beranda: melihat ketiga jalur, memilih satu, melanjutkan materi terakhir.
2. Halaman jalur: daftar materi berurutan dengan status selesai.
3. Halaman materi: membaca, berlatih dialog (jalur Inggris), lalu kuis. Materi selesai bila minimal 60% jawaban benar.
4. Simulasi TOEFL: pilih paket singkat (20 soal, 20 menit) atau lengkap (140 soal, 115 menit), lalu baca pembahasan tiap soal.
5. Latihan interview: pilih backend, DevOps, atau gabungan, jawab 6 pertanyaan lewat obrolan, lalu baca hasil dan contoh jawabannya.

## Arsitektur

- `backend/`: Spring Boot 3.5, Java 17. Memuat konten dari JSON di classpath saat start, menyajikannya, dan menilai jawaban. Tanpa state.
- `frontend/`: React + TypeScript + Vite. `npm run build` menulis ke `backend/src/main/resources/static`, sehingga produksi cukup satu JAR.
- HashRouter, jadi server tidak perlu aturan fallback SPA.

| Endpoint | Isi |
| --- | --- |
| `GET /api/courses` | Semua jalur dan materi, tanpa kunci jawaban |
| `POST /api/courses/{course}/lessons/{lesson}/grade` | Body `{"answers":[0,2,null]}`, hasil per soal dengan kunci dan pembahasan |
| `GET /api/toefl/simulations?number=1` | Semua paket, seksi, dan soal, tanpa kunci jawaban |
| `POST /api/toefl/simulations/{id}/grade?number=1` | Sama seperti di atas; jawaban urut mengikuti urutan seksi |
| `GET /api/interview` | Semua pertanyaan interview, tanpa rubrik dan contoh jawaban |
| `POST /api/interview/answer` | Body `{"question":"id","turns":[{"asked":"...","answer":"..."}]}`, balasan pewawancara |

Error: id tidak dikenal 404; jumlah jawaban tidak sama dengan jumlah soal, atau body rusak, 400. `null` berarti tidak dijawab dan dihitung salah.

## Keputusan

- Kunci jawaban tidak pernah ikut dalam respons GET. Diuji.
- Progres disimpan di `localStorage`. Belum ada akun, jadi progres tidak pindah antar perangkat. Data rusak di `localStorage` dianggap kosong.
- Jawaban simulasi yang sedang berjalan dan waktu berakhirnya disimpan di `sessionStorage` agar refresh tidak menghapusnya. Waktu habis mengirim jawaban otomatis. Bila pengiriman gagal, jawaban tetap ada dan bisa dikirim ulang.
- Audio Listening dan contoh dialog memakai `speechSynthesis` browser. Bila tidak ada suara Inggris, transkrip bisa dibuka.
- Latihan bicara memakai `SpeechRecognition` (Chrome, Edge). Browser lain tetap bisa mendengar dan membaca. Hasilnya kata yang terdengar cocok, bukan nilai pelafalan. Chrome mengirim audio ke layanan pengenal suaranya, jadi UI memberi tahu.
- Paket lengkap menampilkan perkiraan skor 310 sampai 677 beserta kisarannya (`frontend/src/score.ts`). Dasarnya tabel kisaran Kasetsart University Language Testing Institute, karena tabel ETS berbeda untuk tiap versi tes dan tidak dipublikasikan. Paket singkat hanya menampilkan jumlah benar.

## Kontrak dan kasus tepi (hasil review)

Indeks pilihan mulai dari 0. Soal Listening punya `audio`, daftar kalimat bergantian laki-laki lalu perempuan. Respons grade:

```json
{ "correct": 1, "total": 2, "results": [{ "correct": true, "answer": 1, "explanation": "...", "notes": ["...", null, "...", "..."] }] }
```

Total per seksi dihitung frontend dari urutan soal. Indeks di luar rentang atau bukan bilangan bulat dibalas 400.

`notes` berisi alasan tiap pilihan salah, sejajar dengan pilihannya. Nilainya `null` untuk kunci, dan seluruhnya `null` bila soal tidak punya catatan.

Teks bacaan (`passage`) dan rekaman panjang (`talk`) ditulis di soal pertama, lalu berlaku sampai soal berikutnya yang punya `passage` atau `talk`.

Paket lengkap disusun dari `bank.json` menurut nomornya (`Bank.java`). Nomor yang sama selalu menghasilkan soal yang sama, jadi server tetap tanpa state dan penilaian cukup menerima nomornya.

- Percakapan pendek, Structure, dan Written Expression ditulis sebagai 140 pola dengan isi yang berganti (`vars`), sekitar 8.000 versi. Tidak ada yang berulang di 100 paket pertama. Diuji.
- Percakapan panjang (30), ceramah (45), dan teks Reading (75) ditulis utuh, karena teks hasil pola tidak akan wajar. Isinya baru sampai paket ke-15, lalu dipakai lagi dalam susunan lain.
- Browser menyimpan nomor berikutnya di `localStorage` setelah sebuah paket dinilai.

Paket singkat: 6 Listening, 8 Structure, 6 Reading. Paket lengkap mengikuti jumlah ITP Level 1: 50, 40, 50, dengan satu batas waktu gabungan, bukan per seksi. Peserta boleh pindah seksi dan memutar ulang audio.

- Fase: `idle -> running -> submitting -> graded`, atau `failed` bila pengiriman gagal lalu bisa dikirim ulang.
- Sisa waktu dihitung dari waktu berakhir yang tersimpan, bukan dari hitungan detik. Sesi yang dibuka setelah lewat waktu langsung dikirim.
- Jawaban terkunci saat waktu habis. Hanya satu pengiriman berjalan. Sesi dihapus setelah dinilai.
- Sesi tersimpan dengan jumlah jawaban yang tidak cocok dibuang.
- Audio menunggu `voiceschanged`, dihentikan saat pindah halaman, dan membuka transkrip bila gagal.
- Mikrofon ditolak, tidak ada suara, dan gangguan jaringan punya pesan sendiri. Latihan bicara tidak menghalangi kuis.

Tidak diambil: nomor versi konten dan respons 409. Sesi hanya hidup di satu tab, paling lama 115 menit.

## Interview

- `interview.json` berisi 60 pertanyaan backend dan 60 DevOps. Tiap pertanyaan punya 3 poin yang dicari, masing-masing dengan kata kunci dan pertanyaan lanjutan, serta contoh jawaban.
- Server tetap tanpa state: browser mengirim ulang percakapan satu pertanyaan di setiap giliran, paling banyak 3 jawaban berisi 4.000 huruf. `review` hanya dikirim saat pertanyaannya selesai, jadi rubriknya tidak bocor lebih awal.
- Browser memilih soal (`frontend/src/interview.ts`) dan mencatat yang sudah keluar di `localStorage`. Tidak ada yang berulang selama 10 sesi satu bidang atau 20 sesi gabungan. Setelah itu yang paling lama keluar dipakai lagi.
- Penilainya mencocokkan kata kunci: gratis dan tanpa layanan luar, tetapi tidak memahami kalimat.
- Karena penilaian bisa keliru, pengguna bisa mengoreksi tiap poin di hasil akhir.

## Kurikulum DevOps

29 materi dalam 5 modul: 18 teori, 10 praktik, dan 1 proyek akhir. Tiap materi menautkan sumber yang topiknya diikuti.

- Urutan modul mengikuti KodeKloud dan roadmap.sh. Isi modul DevSecOps mengikuti OWASP DevSecOps Guideline, LFS262, dan WA Induction.
- Teks ditulis sendiri. Sumber hanya ditautkan, karena sebagian berbayar atau tidak mencantumkan lisensi.
- Bab Compliance Auditing di panduan OWASP masih kosong, jadi tidak dipakai sebagai rujukan.
- `id` materi lama tidak diubah agar progres tersimpan tetap berlaku.
- Semua praktik memakai satu proyek, `praktik/toko`, yang tumbuh dari repositori kosong sampai Kubernetes. Tiap file langsung dalam bentuk akhirnya, jadi peserta tidak perlu menambal file lama.
- Isi file dibaca dari proyek itu, tidak disalin ke JSON, supaya materi tidak pernah berbeda dari yang diuji.
- Jalur tanpa biaya selalu ada: server tiruan, `terraform test` dengan provider tiruan, dan kind.
- Sidebar materi hanya menampilkan modul yang sedang dibuka. Beranda menampilkan 6 materi pertama tiap jalur.

## Tidak dibangun

Akun, database, pembayaran, sertifikat, panel admin, komentar. Tidak diminta.

## Arah visual (unslop)

- Produk: tempat orang Indonesia menyiapkan diri untuk kerja di tim infrastruktur, termasuk bahasa Inggrisnya.
- Karakter: mantap, teknis, sabar.
- Dunia: ruang operasi malam hari dan jalur penyeberangan. Netral bertinta gelap, aksen biru kobalt.
- Momen: tumpukan layer image Docker isometrik di hero, tempat warna berarti "dari cache" atau "dibangun ulang".
- Ciri: titik persegi di garis jalur. Terisi berarti selesai.

## Verifikasi

Test backend: kunci tidak bocor, penilaian, 400/404, integritas konten. Test frontend: pencocokan ucapan. Lalu uji di Chrome sungguhan pada ukuran desktop dan mobile.
