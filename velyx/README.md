# VELYX

**Tujuan V1.** Buat aplikasi Android dan iOS yang membantu orang menerjemahkan kalimat sehari-hari dan langsung mengucapkan hasilnya. Pengguna bisa bicara atau mengetik. Setiap hasil menampilkan kalimat asal, terjemahan, dan **VELYX Sprechschrift**, yaitu ejaan bantu yang mudah dibaca untuk mengucapkan terjemahan.

**Order Fiverr $700 USD dengan waktu pengerjaan 25 hari.** Thomas mengonfirmasi order pada 16 November 2026 pukul 5.12 PM menurut salinan chat. Pakai custom offer tanggal itu sebagai acuan scope dan halaman order Fiverr untuk tanggal jatuh tempo aktual. [Custom offer dan konfirmasi Thomas](<C:/Users/Deni/.codex/attachments/bf425f1a-dac9-4bcb-8e48-a7b5134e084e/Pasted text.txt:480>)

**Stack mobile.** VELYX memakai Expo dengan React Native dan TypeScript. Dari Windows, Deni bisa memicu EAS Build untuk kedua platform dan mengunggah build iOS ke TestFlight lewat EAS Submit. [Expo Build](https://docs.expo.dev/build/setup/) · [Expo Submit](https://docs.expo.dev/deploy/submit-to-app-stores/)

[Task list dan progres](tracker.html) · [Rencana teknis dan checklist serah terima](TECHNICAL-PLAN.md) · [Setup infrastruktur](INFRASTRUCTURE.md)

## Implementasi tahap pertama

Proyek Expo ada di `velyx/mobile/` dan API Node.js di `velyx/api/`. Antarmuka memakai Jerman sebagai bawaan dan menyediakan English di Pengaturan. Penerjemah mulai dari Jerman → Italia dan menyediakan enam arah, rekaman hingga 30 detik, input teks, dan tiga blok hasil.

Dari root project, pasang dependensi mobile dan jalankan preview. App akan memakai API Railway production.

```powershell
npm ci --prefix velyx/mobile
npm run web --prefix velyx/mobile
# Atau jalankan Expo Go
npm start --prefix velyx/mobile -- --go
```

Untuk mengembangkan API secara lokal, jalankan `npm start --prefix velyx/api` dan set `EXPO_PUBLIC_API_URL` secara eksplisit. Port lokal default `4325`, dengan host `localhost` untuk browser dan `10.0.2.2` dari emulator Android. Profil EAS `preview`, `production`, dan `testflight` tersedia untuk APK uji, Android App Bundle, dan build iOS.

API production sudah terhubung ke Gemini. [Readiness API](https://velyx-api-production.up.railway.app/ready), teks enam arah, audio M4A, dan WebM lulus uji live. Hasil verifikasi dan gerbang build berikutnya ada di [catatan infrastruktur](INFRASTRUCTURE.md) dan [tracker](tracker.html).

## Akun pengguna

Aplikasi memakai Supabase Auth untuk daftar dan masuk dengan email serta kata sandi VELYX, kirim ulang konfirmasi email, lupa atau ganti kata sandi, dan keluar. Gmail dapat dipakai sebagai alamat email. Pengguna bisa membuka penerjemah sebagai tamu atau membuka akun melalui tombol di bagian atas. Supabase menyimpan akun di Postgres dan sesi mobile disimpan di Expo SecureStore.

## Tutorial, trial, dan langganan

Buka [VELYX Web](https://velyx-api-production.up.railway.app/) di HP atau desktop. Tutorial menawarkan coba gratis dan login langsung. Kuota awal adalah dua hasil sukses per pasangan Jerman ↔ Italia, Prancis, atau Inggris. Kuota dibagi antara kedua arah dan antara teks serta suara. Penggunaan tamu dipindahkan ke akun saat login tanpa mengulang jatah.

Langganan web memakai Stripe Checkout live dengan harga sementara **CHF 5 per bulan**. Menu langganan menyediakan akses portal untuk pengelolaan tagihan. Pembelian native untuk distribusi App Store dan Google Play masih perlu integrasi sesuai aturan store. [Apple App Review](https://developer.apple.com/app-store/review/guidelines/#in-app-purchase) · [Google Play Payments](https://support.google.com/googleplay/android-developer/answer/10281818?hl=en)

Penghapusan akun tersedia di source aplikasi dan halaman Railway `/account/delete`. Keduanya meminta sandi VELYX dan memakai Edge Function Supabase `delete-account`. Pengiriman email publik, deployment penghapusan, dan uji di perangkat tercatat di [checklist rilis akun](INFRASTRUCTURE.md#checklist-rilis-akun).

## Yang dikerjakan untuk order ini

| Bagian | Hasil yang dijanjikan |
| --- | --- |
| Aplikasi | Aplikasi mobile dengan UI sederhana. Serahkan build yang bisa diuji di Android **dan** iOS, beserta pengujian dan perbaikan bug. |
| Bahasa | Jerman ↔ Italia, Jerman ↔ Prancis, dan Jerman ↔ Inggris. Total **empat bahasa, tiga pasangan, enam arah** dengan Jerman di setiap pasangan. |
| Input | Mikrofon dengan speech-to-text dan kolom input teks manual. Keduanya mendukung semua arah terjemahan dalam order. |
| Hasil | Kalimat yang dikenali atau diketik, terjemahan AI, dan Sprechschrift dari kalimat hasil terjemahan. |
| Trial dan langganan | Dua kalimat gratis per bahasa, lalu ajakan berlangganan. Order mencakup paywall dan fungsi pembayaran langganan yang dapat diuji. |
| Konfigurasi | Isian Fiverr mencantumkan 3 layar/fitur, 3 integrasi API, 1 konfigurasi database, 1 setup autentikasi, dan 1 integrasi pembayaran. Nama layar, penyedia API, dan metode login belum dirinci di offer. |

[Klarifikasi Deni dan rincian custom offer](<C:/Users/Deni/.codex/attachments/bf425f1a-dac9-4bcb-8e48-a7b5134e084e/Pasted text.txt:443>)

### Contoh satu penggunaan

1. Pengguna memilih Jerman → Italia, lalu mengucapkan atau mengetik **Ich hätte gerne einen Milchkaffee.**
2. VELYX menampilkan teks asal dan hasil **Vorrei un caffè latte.**
3. Di bawah hasil, VELYX menampilkan **Worr-REI un kaff-FE LAT-te** agar pengguna yang terbiasa membaca bahasa Jerman bisa mengucapkan kalimat Italia itu.

Pola yang sama berlaku untuk keenam arah. Bahasa sumber menentukan acuan pembaca untuk ejaan Sprechschrift. Bahasa tampilan dipilih secara terpisah dari pasangan penerjemahan. [Contoh alur Thomas, 25 Oktober](<C:/Users/Deni/.codex/attachments/bf425f1a-dac9-4bcb-8e48-a7b5134e084e/Pasted text.txt:26>) · [Referensi hasil](C:/Users/Deni/Downloads/VELYX-Screen3.jpg)

### Serah terima, biaya, dan pekerjaan terpisah

- **Build uji.** Serahkan APK Android yang dapat dipasang langsung dan build iOS via TestFlight untuk tester yang diundang. EAS Build menjalankan build dan signing iOS di cloud dengan akses Apple Developer Program. Deni mengoordinasikan uji di iPhone milik Thomas atau tester lain. Siapkan akses perangkat uji jarak jauh bila diperlukan. [Chat distribusi uji, 15 November](<C:/Users/Deni/.codex/attachments/bf425f1a-dac9-4bcb-8e48-a7b5134e084e/Pasted text.txt:417>) · [Panduan TestFlight](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/)
- **Order terpisah.** Publikasi resmi ke Google Play dan App Store pernah ditawarkan $200 untuk keduanya. Mengubah DiMe di Syntext menjadi halaman promosi VELYX pernah ditawarkan $50. [Penawaran terpisah, 12 November](<C:/Users/Deni/.codex/attachments/bf425f1a-dac9-4bcb-8e48-a7b5134e084e/Pasted text.txt:373>)
- **Biaya eksternal.** Biaya pendaftaran developer dan pemakaian API/cloud berada di luar $700. Dengan jalur EAS, cek kuota build dan biaya perangkat uji iPhone jarak jauh bila diperlukan. Deni berkomitmen mengecek dan membicarakan biayanya dengan Thomas sebelum memakai layanan berbayar. [Klarifikasi biaya iOS, 9 November](<C:/Users/Deni/.codex/attachments/bf425f1a-dac9-4bcb-8e48-a7b5134e084e/Pasted text.txt:299>) · [Eksklusi custom offer](<C:/Users/Deni/.codex/attachments/bf425f1a-dac9-4bcb-8e48-a7b5134e084e/Pasted text.txt:501>)
- **Kualitas dan dukungan.** Deni menjanjikan versi uji, pengujian dan penyempurnaan Sprechschrift pada minimal 20 kalimat Italia sehari-hari, serta perbaikan bug karena implementasinya. Durasi dukungan tidak disebutkan. Untuk Inggris dan Prancis, chat juga menyebut perlunya uji Sprechschrift tanpa menetapkan jumlah sampel. [Kesepakatan pengujian dan dukungan, 26 Oktober](<C:/Users/Deni/.codex/attachments/bf425f1a-dac9-4bcb-8e48-a7b5134e084e/Pasted text.txt:108>) · [Penambahan bahasa, 2 November](<C:/Users/Deni/.codex/attachments/bf425f1a-dac9-4bcb-8e48-a7b5134e084e/Pasted text.txt:195>)

## Cara memakai referensi yang dikirim Thomas

| Sumber | Perannya untuk V1 |
| --- | --- |
| Chat September dan demo ZIP | Konsep awalnya latihan percakapan dengan avatar yang masuk ke adegan, tiga level jawaban, dan ejaan bantu seperti `dschörmän`. ZIP berisi halaman web, foto Amelie, dan README. HTML memuat skenario serta respons Italia yang sudah ditulis, dengan mikrofon untuk latihan mengucapkan respons terpilih. Contoh ejaan bantu bisa dipakai untuk kalibrasi. Avatar 2D/3D, lip-sync, dialog realtime, skenario, tiga level jawaban, progres belajar, dan pembacaan suara dari demo berada di luar order V1. [Demo.01.zip](C:/Users/Deni/Downloads/Demo.01.zip) |
| Proposal 26 Oktober | Penawaran web $550 / 15 hari untuk browser di Syntext, mengganti DiMe, suara saja, Jerman → Italia, gratis sampai 31 Desember 2026 dan harga 1.50/bulan mulai 1 Januari 2027, dengan mata uang yang belum diputuskan. Penawaran web naik ke $650 pada 2 November ketika Prancis dan Inggris ditambahkan. Keputusan mobile, input suara dan teks, enam arah, serta trial berdasarkan pemakaian tercatat di offer $700. Prinsip UI minimal, tiga blok hasil, dan uji kualitas pelafalan tetap relevan. [Proposal, hal. 1](C:/Users/Deni/Downloads/VELYX_Development_Proposal_Formal.pdf) · [Revisi harga web, 2 November](<C:/Users/Deni/.codex/attachments/bf425f1a-dac9-4bcb-8e48-a7b5134e084e/Pasted text.txt:230>) |
| Screenshot 1 | Referensi pemilihan bahasa antarmuka dengan pilihan yang jelas dan tombol lanjut. Nama aplikasi Go My Go serta contoh bahasa English/Nepali berasal dari gambar referensi. [VELYX-Screen1.jpg](C:/Users/Deni/Downloads/VELYX-Screen1.jpg) |
| Screenshot 2 | Referensi pemisahan bahasa sumber dan tujuan. Spanish dan label belajar di gambar adalah contoh tampilan. Gunakan pasangan bahasa dan fungsi terjemahan dari offer. [VELYX-Screen2.jpg](C:/Users/Deni/Downloads/VELYX-Screen2.jpg) |
| Screenshot 3 | Referensi utama layar translator. Ambil pemilih bahasa, tombol mikrofon, dan susunan teks asal, terjemahan, serta Sprechschrift. Tambahkan kolom teks manual sesuai order. [VELYX-Screen3.jpg](C:/Users/Deni/Downloads/VELYX-Screen3.jpg) |
| Sketsa logo 16 November | Masukan branding setelah order. Thomas menggabungkan *Sprachen* dan *Sprechen* lewat bentuk A/E. Deni setuju mempertimbangkannya dalam desain. Pemakaian akhir belum diputuskan. [Chat logo](<C:/Users/Deni/.codex/attachments/bf425f1a-dac9-4bcb-8e48-a7b5134e084e/Pasted text.txt:528>) · [Sketsa](C:/Users/Deni/Downloads/sprachensprechenlogo.jpg) |

## Detail yang belum dikunci

- **Harga akhir dan batas pelanggan.** Deni menetapkan 5 untuk harga sementara, diterapkan sebagai CHF 5 per bulan mengikuti mata uang akun Stripe SYNTEXT dan rencana langganan bulanan. Harga akhir dan kebutuhan batas pemakaian pelanggan masih bisa disesuaikan setelah biaya riil diukur. [Diskusi biaya dan model bisnis, 9 November](<C:/Users/Deni/.codex/attachments/bf425f1a-dac9-4bcb-8e48-a7b5134e084e/Pasted text.txt:322>)
- **Distribusi mobile.** Pembelian native, uji perangkat, dan build baru masih terbuka. Aplikasi lama memerlukan pembaruan untuk mengirim identitas trial yang diwajibkan API.
