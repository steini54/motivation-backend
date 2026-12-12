# Progres VELYX

Pembaruan 10 Desember 2026. Status di bawah merangkum verifikasi terakhir dan hasil uji yang dilaporkan Deni serta Thomas.

**Android v5 sudah dirilis ke Google Play Internal Testing.** Pembelian berhasil di v4 menurut uji Deni. Perubahan tampilan langganan di v5 masih perlu dikonfirmasi di HP. **iOS build 2 sudah ada di TestFlight**, semua syarat Apple Active, dan langganan iOS sudah tersambung di RevenueCat. Uji pembelian dan restore iOS masih menunggu tahap testing.

## Fitur inti dan akun

| Bagian | Progres | Verifikasi yang tersisa |
| --- | --- | --- |
| Penerjemah | Input teks dan suara, enam arah antara Jerman dan Italia, Prancis, atau Inggris. Hasil menampilkan transkrip, terjemahan, dan Sprechschrift. Uji singkat dengan Gemini di Railway lulus untuk enam arah serta audio M4A dan WebM. | Uji kualitas pelafalan dengan lebih banyak kalimat dan jalankan alur lengkap pada perangkat. |
| Tutorial dan trial tamu | Tutorial tersedia dalam bahasa Jerman dan Inggris. Uji production memverifikasi dua kalimat gratis per pasangan, lalu membuka paywall pada permintaan ketiga. | Uji saat pengguna berpindah dari tamu ke akun pada perangkat. |
| Akun | Supabase Auth terhubung. Daftar, konfirmasi, login, logout, dan reset sandi sudah tersedia. Resend mengirim email konfirmasi dan reset ke penerima uji. Pengaturan menyediakan pilihan bahasa Jerman atau Inggris dan ganti sandi. | Uji tautan email dan reset dari inbox sungguhan di Android dan iOS. Uji penghapusan akun dari aplikasi dan web dengan akun sekali pakai. |
| Backend langganan | Railway melaporkan billing native terkonfigurasi pada pengecekan terakhir. Enam tes backend billing lulus, termasuk pembatasan akses sandbox ke akun yang diizinkan. | Uji aktivasi Pro dan perubahan akses penerjemah setelah pembelian, restore, pembatalan, dan akhir periode. |

## Android

- Produk `velyx_pro_monthly` dengan base plan `monthly` aktif di Indonesia, Jerman, dan Amerika Serikat. Harga yang tercatat adalah Rp37.000, €2, dan US$2 per bulan.
- Deni berhasil membeli langganan di v4. Saat itu tombol **Subscribe** masih terlihat setelah pembelian.
- Di v5, konfirmasi RevenueCat menampilkan status Pro dan tombol **Kelola langganan**. Pop-up **Welcome to VELYX Pro!** muncul saat pembelian baru terkonfirmasi. Typecheck, pemeriksaan dependensi Expo, dan bundel lokal Android lulus sebelum build.
- Google Play CLI mengonfirmasi `versionCode 5` dengan status `completed` di track `internal`. Track production kosong saat verifikasi. Berikutnya uji tampilan dengan akun yang sudah berlangganan, lalu uji pop-up dari transaksi baru memakai akun license tester dan kartu uji Google Play.

[Build Expo v5](https://expo.dev/accounts/velyx/projects/velyx/builds/f06e6c10-5fb0-416c-95d5-c8612d930f33) · [VELYX di Google Play](https://play.google.com/store/apps/details?id=com.velyx.translator)

## Revisi UI, tampilan Pro, dan status langganan (12 Desember 2026)

- **Phrasebook.** Tombol Back seukuran isinya dan berjarak dari garis atas. Setiap tampilan dimulai dari posisi paling atas.
- **Account.** Kuota gratis berbentuk pil yang bisa digeser. Ikon pada baris aksi memakai ukuran dan kotak yang sama.
- **VELYX Pro.** Halaman upgrade memakai latar gelap dengan aksen emas dan daftar manfaat. Pop-up sukses muncul setelah pembelian atau pemulihan langganan, juga saat halaman upgrade sudah ditutup.
- **Loading status.** Penyegaran berjalan di latar belakang: status yang sudah diketahui tetap tampil dan tombol tetap aktif. Pembacaan store dibatasi 12 detik dan status server 15 detik. Kegagalan sekarang menampilkan "Status unavailable", bukan "Checking status …" tanpa akhir.
- **API (live, deployment `af24d2ae`).** `/v1/access` membaca kuota, penagihan web, dan RevenueCat secara paralel.
- **Build.** Android versionCode 9 (EAS `ce0b9056`) di Internal Testing sebagai "VELYX v9". iOS build 6 (EAS `2a12fbed`) di TestFlight. Tampilan dan alur belum diuji di HP.
- **Skenario tes.** Lihat [TEST-SCENARIO.md](TEST-SCENARIO.md).

## Percepatan suara dan terjemahan (11 Desember 2026)

- **Sebab lambat.** Mode suara memakai dua panggilan Gemini berurutan (transkripsi, lalu terjemahan). Keduanya memakai thinking bawaan Gemini 3.5 Flash (`medium`). Cek kuota ke Supabase (Singapura) berjalan sebelum model dipanggil, dan server berada di `us-west2`, jauh dari pengguna di Swiss. Log Railway mencatat 6,3–11,6 detik per permintaan suara.
- **Perbaikan API (live, deployment `d789a295`).**
  - Suara sekarang memakai satu panggilan yang menghasilkan transkrip, terjemahan, dan Sprechschrift sekaligus.
  - `thinkingLevel` diatur `minimal`; bisa diubah lewat variabel `VELYX_GEMINI_THINKING` (`minimal`/`low`/`medium`/`high`).
  - Cek kuota dan langganan berjalan paralel dengan model. Jika kuota ditolak, panggilan model dibatalkan.
  - Region Railway pindah ke `europe-west4` (Belanda).
- **Hasil uji live.** Tiga permintaan suara berdurasi 2,3–3,2 detik di server, transkrip dan terjemahan benar. Tes backend 12/12 lulus.
- **Perbaikan app.** Rekaman memakai AAC mono 16 kHz 32 kbps, bukan stereo 44,1 kHz 128 kbps, sehingga ukuran unggahan turun sekitar empat kali.
- **Build v8 / build 5.** Android versionCode 8 (EAS `2994aa14`) live di Internal Testing sebagai "VELYX v8". iOS build 5 (EAS `e3c507f9`) berstatus `VALID` / `IN_BETA_TESTING` di grup internal TestFlight.

## Perbaikan setelah uji v6 (10 Desember 2026, malam)

- Persetujuan AI disimpan permanen di SecureStore (`velyx-ai-consent`). Pengguna cukup menyetujuinya sekali, dan bisa mencabutnya di Konto.
- Phrasenbuch untuk akun yang login kini tersimpan di tabel Supabase `velyx_phrases`. Tabel ini memakai RLS (setiap akun hanya bisa mengakses barisnya sendiri) dan ikut terhapus bersama akun. Migrasinya ada di `supabase/migrations/20261210000300_phrasebook.sql`. Tamu tetap memakai penyimpanan lokal.
- Edge Function `delete-account` sebelumnya belum di-deploy, sekarang sudah aktif.
- Listing Play (de/en) sudah dilengkapi dengan ikon, feature graphic, 2 screenshot, dan deskripsi. Listing App Store versi 1.0 (de/en) sudah dilengkapi dengan subtitle, deskripsi, kata kunci, URL privasi, dan 2 screenshot 6.9". Nama en-US adalah "VELYX Translator" karena nama "VELYX" sudah dipakai akun lain.
- Build terbaru: Android `versionCode 7` ("VELYX v7", internal, `completed`, EAS `6154d5d3`) dan iOS build `4` (`VALID` / `IN_BETA_TESTING`, EAS `9342dfe9`).

## Build empat tab (10 Desember 2026, malam)

- **Android:** `versionCode 6`, EAS [`8443e06c`](https://expo.dev/accounts/velyx/projects/velyx/builds/8443e06c-ba3c-4550-9d1b-fe74fc1bc1a5), dirilis ke track `internal` sebagai "VELYX v6" lewat `gplay release`. Statusnya `completed`. AAB memuat adaptive icon baru (foreground logo teal, latar `#081724`, versi monochrome).
- **iOS:** build `3`, EAS [`94de46f9`](https://expo.dev/accounts/velyx/projects/velyx/builds/94de46f9-1352-435e-baba-adc8e633ebc9), di TestFlight dengan status `VALID` / `IN_BETA_TESTING`, memakai ikon `assets/icon.png`. `eas submit --groups VELYX` gagal karena nama grup itu tidak ada, tetapi build tetap masuk grup internal yang ada lewat distribusi otomatis. `--what-to-test` hanya tersedia di paket Enterprise Expo.
- UI empat tab masih menunggu uji di HP.

## iOS

Diperbarui 10 Desember 2026, sore.

- **Build TestFlight pertama tersedia.** Versi 0.1.0 build 2 ([EAS build `0b638249`](https://expo.dev/accounts/velyx/projects/velyx/builds/0b638249-5eed-4b56-b2a4-4c8715d86b6b)) diunggah lewat `eas submit` dan berstatus `VALID` / *Ready for Beta Testing*. Export compliance terjawab otomatis lewat `ios.config.usesNonExemptEncryption: false`. Signing aktif sampai 5 Desember 2027.
- **SDK RevenueCat dipin ke `react-native-purchases` 11.1.1.** Versi 12 menghapus dukungan CocoaPods dan membuat build iOS gagal di `pod install`; RevenueCat menyarankan SDK 11 untuk Expo yang masih memakai CocoaPods. Versi 11.x berikutnya jangan dipakai tanpa cek, karena CocoaPods trunk read-only sejak 2 Desember 2026. Build Android berikutnya juga memakai 11.1.1, jadi alur langganan Android perlu dicek ulang.
- **Semua syarat Apple Active**, dicek dari App Store Connect: Paid Apps Agreement (7 Des 2026 – 3 Des 2027), rekening bank VELYX (CHF), W-8BEN dan Certificate of Foreign Status, serta Digital Services Act.
- **RevenueCat:** In-App Purchase Key dan App Store Connect API key (`2LJ5UNW775`, App Manager) valid. Langganan `velyx_pro_monthly` (`prod473b8a039b`, grup "VELYX Pro", P1M) dibuat lewat RevenueCat dan berstatus `READY_TO_SUBMIT` di Apple. Harga: DE €2,00, AT €2,00, CH CHF 2,00, US $2,00, ID Rp37.000. Tersedia di AT, CH, DE, ID, dan US. Produk ini sudah ditautkan ke entitlement `velyx_pro` dan paket `$rc_monthly` di offering `velyx`.
- **Sandbox:** satu Sandbox Apple Account dibuat di App Store Connect dengan negara Indonesia. Backend hanya mengakui pembelian sandbox dari akun di `VELYX_REVENUECAT_SANDBOX_ACCOUNTS`. Uji iOS perlu akun VELYX baru, karena akun Deni sudah dipakai berlangganan di Android.
- **Tahap testing belum dijalankan.** Pembelian dan restore iOS belum terbukti, jadi langganan iOS belum dinyatakan beres.
- **Sebelum submit ke App Store:** ganti screenshot review produk yang masih placeholder, ajukan langganan pertama bersama versi aplikasi, dan putuskan cara backend mengakui pembelian sandbox dari reviewer Apple.

[App Store Connect VELYX](https://appstoreconnect.apple.com/apps/6842947039) · [RevenueCat iOS](https://app.revenuecat.com/projects/a5765d18/apps/app084d2fdbad)

## Catatan proyek

[Task tracker](tracker.html) · [Infrastruktur](INFRASTRUCTURE.md) · [Rencana teknis](TECHNICAL-PLAN.md)

## Ikon baru (12 Desember 2026)

- Ikon iOS dan Android standar: `assets/velyx-speech-app-icon-v2.png`. Foreground adaptif: `assets/velyx-speech-android-foreground-v2.png` di atas `#FFFFFF`.
- `monochromeImage` dilepas karena masih berisi logo lama.
- Android versionCode 10 (EAS `053939ed`) live di Play internal. iOS build 7 (EAS `4f7ab7bd`) terkirim ke App Store Connect.
