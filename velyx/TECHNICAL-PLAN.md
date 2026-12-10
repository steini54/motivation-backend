# VELYX — Rencana teknis V1

[Acuan order dan cara menjalankan](README.md) · [Tracker progres](tracker.html)

**Stack yang ditetapkan untuk V1 adalah Expo (React Native + TypeScript), dengan EAS Build dan EAS Submit.** Satu proyek menghasilkan build Android dan iOS. EAS menjalankan build iOS di macOS cloud sehingga proses build dan upload TestFlight bisa dipicu dari Windows. Pembagian layar dan aturan trial di bawah masih usulan. [Infrastruktur EAS Build](https://docs.expo.dev/build-reference/infrastructure/) · [Expo Submit](https://docs.expo.dev/deploy/submit-to-app-stores/)

Tahap pertama menggabungkan pemilih bahasa dan translator dalam satu layar. Autentikasi, migrasi database, trial, dan langganan dijadwalkan di tahap kedua. Opsi layar di bawah mencakup seluruh order.

## Tiga layar atau fitur utama

| Layar | Alur yang diusulkan |
| --- | --- |
| Mulai | Supabase Auth dengan email dan kata sandi, konfirmasi email, pemulihan kata sandi dengan PKCE, serta keluar. Akun menjadi identitas untuk trial dan langganan. Antarmuka awal berbahasa Jerman. |
| Terjemahkan | Pemilih bahasa sumber dan tujuan, tukar arah, tombol mikrofon, kolom teks, dan tiga blok hasil. Tawarkan pilihan valid dari tiga pasangan yang disepakati. Ingat pasangan terakhir pada perangkat. |
| Langganan | Tampilkan sisa trial dan ajakan berlangganan ketika jatah habis. Sediakan harga dari produk store, checkout, status pembelian, dan pemulihan pembelian di layar atau modal yang sama. |

## Arsitektur dan alur hasil

- **Mobile.** Proyek Expo di `velyx/mobile/` memakai Expo Audio untuk rekaman. Untuk modul native billing di tahap kedua, gunakan Expo development build dengan `expo-dev-client`. [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/) · [Integrasi pembayaran di Expo](https://docs.expo.dev/guides/in-app-purchases/)
- **Backend.** API Node.js di `velyx/api/` menerima terjemahan teks dan audio melalui `POST /v1/translate`. API memvalidasi pasangan bahasa, isi teks, jenis audio, dan ukuran request sebelum memanggil provider. Proses inti berjalan dengan data sementara. Penyimpanan pemakaian, autentikasi, dan verifikasi akses masuk migrasi tahap kedua.
- **Integrasi AI.** Backend meminta `gemini-3.5-flash` melalui satu endpoint Gemini `generateContent`. Input suara melewati transkripsi dengan petunjuk bahasa sumber. Input ketik atau hasil transkripsi memakai keluaran JSON terstruktur untuk terjemahan dan Sprechschrift. Pemetaan tiga fungsi ini ke kolom integrasi API di offer perlu dicatat saat serah terima. [Audio Gemini](https://aistudio.google.com/docs/audio) · [Model Gemini 3.5 Flash](https://aistudio.google.com/docs/models/gemini-3.5-flash) · [Isian custom offer](<C:/Users/Deni/.codex/attachments/bf425f1a-dac9-4bcb-8e48-a7b5134e084e/Pasted text.txt:509>)

1. Pengguna memilih pasangan dan arah. Untuk suara, minta izin mikrofon saat diperlukan, rekam dengan `expo-audio`, lalu transkripsikan audio di backend sesuai bahasa sumber. Untuk teks, ambil teks yang sudah diketik. Tangani izin ditolak, audio kosong, putus koneksi, dan retry dengan tetap menyediakan input teks. [Expo Audio untuk Android dan iOS](https://docs.expo.dev/versions/latest/sdk/audio/)
2. Kirim satu kalimat atau frasa ke backend. Batas awalnya 30 detik rekaman, 2 MiB audio, dan 500 karakter teks. Sesuaikan setelah uji latensi dan biaya. [Diskusi durasi, 2 November](<C:/Users/Deni/.codex/attachments/bf425f1a-dac9-4bcb-8e48-a7b5134e084e/Pasted text.txt:202>)
3. Kembalikan `sourceText`, `translation`, dan `sprechschrift`. Terjemahan memakai kosakata sehari-hari dan menjaga maksud, angka, nama, dan negasi. Sprechschrift mengikuti bunyi **terjemahan** dengan ejaan yang mudah dibaca, pemenggalan seperlunya, dan penekanan seperti `kaff-FE`. Tahap ini memakai kebiasaan baca bahasa sumber. Misalnya, Italia → Jerman menghasilkan ejaan bantu bunyi Jerman bagi penutur Italia.

### Kontrak tahap pertama

| Request | Isi |
| --- | --- |
| Teks | `mode: "text"`, `sourceLanguage`, `targetLanguage`, dan `text` |
| Suara | `mode: "voice"`, `sourceLanguage`, `targetLanguage`, `audioBase64`, dan `format` |
| Hasil | `sourceLanguage`, `targetLanguage`, `sourceText`, `translation`, dan `sprechschrift` |
| Error | `error.code` dan `error.message` dengan status HTTP sesuai penyebab |

Kode bahasa yang tersedia adalah `de`, `it`, `fr`, dan `en`, dengan `de` pada setiap pasangan. `GET /health` menunjukkan status proses dan `GET /ready` menunjukkan kesiapan konfigurasi Gemini. Endpoint production ada di [catatan infrastruktur](INFRASTRUCTURE.md). Trial dan hak akses ditambahkan ketika database siap.

## Trial dan pembayaran

- **Aturan trial usulan.** Hitung satu kalimat atau frasa yang berhasil per pengiriman. Dua hasil sukses per akun untuk tiap pasangan `DE–IT`, `DE–FR`, dan `DE–EN`, dengan jatah bersama untuk kedua arah serta input suara dan teks. Setelah jatah pasangan habis, tampilkan ajakan berlangganan dan cegah proses baru pada pasangan itu sampai akses aktif. Konfirmasi cara hitungnya dengan Thomas sebelum mengunci perilaku final.
- **Konsistensi jatah.** Hitung di backend berdasarkan akun. Cadangkan slot secara atomik sebelum proses, catat pemakaian sekali ketika hasil lengkap tersedia, dan lepaskan slot pada kegagalan. Pakai ID permintaan untuk mencegah retry mengurangi jatah dua kali. Dengan begitu, app yang dipasang ulang atau request dari dua perangkat tetap membaca jatah yang sama.
- **Pembayaran.** Usulkan StoreKit di iOS dan Google Play Billing di Android di balik satu fitur langganan. Backend memverifikasi transaksi dengan store sebelum memberi akses, mengikat transaksi ke akun, dan memperbarui hak akses saat transaksi dipulihkan, berakhir, atau direfund. Harga dan periode mengikuti produk store setelah disepakati. Uji dengan pembelian sandbox yang berfungsi. [Apple In-App Purchase](https://developer.apple.com/in-app-purchase/) · [Verifikasi pembelian Google Play](https://developer.android.com/google/play/billing/security)
- **Biaya.** Ukur durasi STT, pemakaian model, biaya per hasil suara dan teks, serta latensi selama pengujian. Gunakan data itu dan estimasi pemakaian pelanggan untuk membahas harga, mata uang, serta batas pemakaian. [Komitmen pengukuran biaya, 26 Oktober](<C:/Users/Deni/.codex/attachments/bf425f1a-dac9-4bcb-8e48-a7b5134e084e/Pasted text.txt:130>)

## Build dan pengujian dari Windows

- **Android.** Gunakan development build untuk pengembangan di emulator atau perangkat Android. Untuk serah terima, profil EAS `preview` dengan distribusi internal menghasilkan APK yang bisa dipasang dari tautan build. [Distribusi internal EAS](https://docs.expo.dev/build/internal-distribution/)
- **iOS.** Siapkan profil EAS `testflight` untuk build iOS dengan signing distribusi store. Jalankan build di EAS, lalu gunakan EAS Submit untuk mengunggahnya ke App Store Connect agar tersedia di TestFlight. Siapkan proyek Expo dan akses yang sesuai ke Apple Developer Program aktif serta App Store Connect milik Thomas agar Deni bisa melakukan signing dan upload. Undangan pertama untuk tester eksternal perlu memperhitungkan waktu review beta. [Build dan signing Expo](https://docs.expo.dev/build/setup/) · [Upload iOS dengan EAS Submit](https://docs.expo.dev/submit/ios/) · [Panduan TestFlight](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/)
- **Uji di iPhone.** Atur sesi dengan Thomas atau tester yang punya iPhone. Minta tester memasang build TestFlight dan verifikasi izin mikrofon, rekaman, hasil terjemahan, serta pembelian dan pemulihan langganan sandbox. Jika perlu iPhone jarak jauh, cek dukungan untuk memasang build, input mikrofon, dan transaksi sandbox sebelum menyetujui biaya. [Prasyarat sandbox Apple](https://developer.apple.com/documentation/storekit/in-app_purchase/testing_in-app_purchases_with_sandbox)

## Urutan pengerjaan

1. Buat satu alur utuh Jerman → Italia dari teks dan mikrofon sampai tiga blok hasil. Cocokkan tampilan dengan screenshot 3 dan uji apakah Sprechschrift mudah diucapkan oleh pembaca Jerman. Setelah akses Apple tersedia, buat build iOS awal di EAS untuk memeriksa signing dan menguji mikrofon dengan tester.
2. Tambahkan arah balik dan pasangan Jerman ↔ Prancis serta Jerman ↔ Inggris. Uji Sprechschrift untuk masing-masing arah dan bantu Thomas meninjau hasilnya.
3. Hubungkan autentikasi, database trial, paywall, dan checkout. Pastikan konfigurasi produk uji dan akun store tersedia sebelum pengujian pembayaran end-to-end.
4. Selesaikan uji perangkat, perbaikan, dan serah terima APK Android serta undangan TestFlight. Siapkan akses akun dan tester iPhone secara paralel sejak pengerjaan translator.

## Checklist serah terima

- [ ] Keenam arah bekerja melalui mikrofon dan teks di Android dan iOS. Pengguna melihat teks asal, terjemahan, dan Sprechschrift. Penolakan izin mikrofon, input kosong, dan kegagalan layanan punya jalur pemulihan.
- [ ] Uji dan tunjukkan ke Thomas hasil Sprechschrift untuk minimal 20 kalimat Italia sehari-hari. Cakup kalimat restoran, berbelanja, dan bertanya arah. Uji juga contoh bahasa Inggris, Prancis, dan terjemahan balik ke Jerman. Catat akurasi makna dan apakah pembaca bisa mengucapkannya dengan bantuan ejaan.
- [ ] Verifikasi batas gratis, kegagalan yang mempertahankan jatah, retry, dan munculnya paywall sesuai aturan yang disepakati. Uji pembelian sandbox berhasil, batal, atau tertunda, pemulihan akses, dan akses setelah masa langganan berakhir.
- [ ] **Android.** Serahkan APK yang dapat dipasang dan langkah uji. Untuk menguji Google Play Billing pada APK sideload, siapkan produk uji, package name yang cocok dengan Play Console, dan akun yang terdaftar sebagai license tester. [Pengujian Google Play Billing](https://developer.android.com/google/play/billing/test)
- [ ] **iOS.** Build dari EAS sudah terpasang di iPhone melalui TestFlight. Catat hasil uji mikrofon dan langganan sandbox dari perangkat tester. [Panduan TestFlight](https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/)
- [ ] Sertakan cara instalasi, cara menguji langganan, hasil uji, perbaikan bug, dan hasil pengukuran biaya untuk keputusan harga.
