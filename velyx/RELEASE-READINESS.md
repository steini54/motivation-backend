# VELYX: progres rilis dan syarat naik tahap

Terakhir dicek: 11 Desember 2026, lewat `gplay` (Google Play API), App Store Connect API, EAS, RevenueCat, dan Supabase. Statusnya diperbarui setiap kali ada perubahan.

**Keterangan:** ✅ sudah, ❌ belum, ❓ belum bisa dicek lewat API (cek di Console), 👤 perlu keputusan atau aksi manusia.

## Posisi sekarang

| Tahap | iOS | Android | Status |
|---|---|---|---|
| 1. Uji internal (tim sendiri, tanpa review) | TestFlight Internal | Internal Testing | **Di sini** |
| 2. Uji ke orang luar (review singkat) | TestFlight External (+ link publik) | Closed Testing (undangan) / Open Testing (publik) | Belum |
| 3. Rilis publik (review penuh) | App Store | Production | Belum |

| | iOS | Android |
|---|---|---|
| Build terbaru | 0.1.0 build **4** (EAS `9342dfe9`) | 0.1.0 versionCode **7** (EAS `6154d5d3`) |
| Distribusi | TestFlight grup internal **"Test1"** (1 tester, distribusi otomatis) | Track `internal`, rilis "VELYX v7", `completed` |
| Ikon | `mobile/assets/icon.png` | Adaptive icon `adaptive-icon.png` + monochrome, latar `#081724` |

## Sudah selesai

**Aplikasi**
- ✅ Empat tab: Übersetzen, Gespräch, Phrasenbuch, Konto (UI menunggu uji di HP).
- ✅ Terjemahan suara/teks lewat API Railway (Gemini) dengan Sprechschrift.
- ✅ Kuota gratis 2 kalimat per pasangan bahasa, dicek di server.
- ✅ Login, daftar, konfirmasi email, reset sandi, ganti sandi, dan nama tampilan (Supabase Auth).
- ✅ Hapus akun: Edge Function `delete-account` aktif sejak 10 Des.
- ✅ Phrasenbuch tersimpan di Supabase `velyx_phrases` dengan RLS. Tamu memakai penyimpanan lokal.
- ✅ Persetujuan AI cukup diberikan sekali per perangkat dan bisa dicabut di Konto.

**Pembayaran**
- ✅ Android: `velyx_pro_monthly` aktif (DE €2, ID Rp37.000, US $2), pembelian sandbox berhasil.
- ✅ iOS: Paid Apps Agreement, rekening bank, dan pajak sudah Active.
- ✅ iOS: `velyx_pro_monthly` ada di App Store Connect (`READY_TO_SUBMIT`) dan sudah ditautkan ke RevenueCat.
- ✅ Backend hanya mengakui pembelian sandbox dari akun tester yang terdaftar di `VELYX_REVENUECAT_SANDBOX_ACCOUNTS`.

**Listing**
- ✅ Google Play (de/en): judul, deskripsi singkat dan lengkap, ikon 512, feature graphic, 2 screenshot.
- ✅ App Store 1.0 (de/en): subtitle, deskripsi, kata kunci, URL privasi, 2 screenshot 6.9". Nama en-US adalah "VELYX Translator" karena nama "VELYX" sudah dipakai akun lain.

## Syarat naik ke tahap 2

### Android: Closed Testing

| Syarat | Status | Siapa |
|---|---|---|
| Build AAB siap | ✅ versionCode 7 | — |
| Store listing (judul, deskripsi, ikon, feature graphic, screenshot) | ✅ | — |
| Kebijakan privasi (URL) | ✅ `velyx-api-production.up.railway.app/privacy.html` | — |
| Track Closed Testing (`alpha`) berisi rilis | ❌ masih kosong | Agent (setelah disetujui) |
| Daftar tester Closed Testing (email / Google Group) | ❌ belum ada | 👤 Deni / Thomas |
| Content rating (kuesioner IARC) | ❓ | 👤 isi di Play Console |
| Data safety | ❓ | 👤 isi di Play Console; jawabannya disiapkan agent |
| Target audience, iklan, app access (akun demo reviewer) | ❓ | 👤 akun demo disiapkan agent |
| Jenis akun developer | ❓ | 👤 Thomas: cek di Play Console → Settings |

`gplay validate --track closed`: 0 blocker. Peringatannya hanya karena track `closed` belum ada dan deklarasi di Console tidak bisa diverifikasi lewat API.

> **Perhatian, akun pribadi:** kalau akun Play developer Thomas adalah akun **pribadi** yang dibuat setelah 13 November 2023, Google mewajibkan **Closed Testing dengan minimal 12 tester yang ikut terus selama 14 hari** sebelum boleh mengajukan Production. Ini syarat waktu paling panjang, jadi sebaiknya dimulai lebih awal.

### iOS: TestFlight External

| Syarat | Status | Siapa |
|---|---|---|
| Build siap untuk Beta App Review | ✅ build 4 `READY_FOR_BETA_SUBMISSION` | — |
| Export compliance | ✅ dijawab otomatis lewat `usesNonExemptEncryption: false` | — |
| Grup External Testing | ❌ belum ada (hanya grup internal "Test1") | Agent |
| Informasi tes: deskripsi beta, email feedback | ❌ belum diisi | 👤 email feedback dari Deni/Thomas |
| Kontak review (nama, email, telepon) | ❌ belum diisi | 👤 Thomas |
| Akun demo untuk reviewer (aplikasi butuh login) | ❌ belum ada | Agent membuat akun uji; 👤 setujui |
| Kirim ke Beta App Review (1–2 hari) lalu aktifkan link publik | ❌ | Agent (setelah disetujui) |

## Syarat naik ke tahap 3 (rilis publik)

**Kedua platform**
- 👤 Hasil uji di HP untuk semua alur di `BLUEPRINT-4-TAB.md` (terjemahan, percakapan, Phrasenbuch, akun, pembelian, restore).
- 👤 Sprechschrift paket frasa dicek penutur asli.
- ❌ Support URL atau halaman bantuan.

**iOS**
- ❌ Versi aplikasi di `app.json` disamakan dengan versi App Store Connect (`1.0`). Sekarang masih `0.1.0`.
- ❌ Screenshot iPhone asli; yang sekarang diambil dari HP Android.
- ❌ Langganan pertama diajukan bersama versi aplikasi, dan screenshot review produk diganti dari placeholder.
- ❌ App Privacy (Nutrition Label) di App Store Connect.
- ❓ Rating usia: deklarasi sudah ada, tetapi rating App Store belum terbentuk.
- ❌ Backend perlu mengakui pembelian sandbox dari reviewer Apple (akunnya tidak dikenal), supaya aplikasi tidak ditolak.

**Android**
- ❌ Syarat 12 tester × 14 hari (kalau berlaku), lalu ajukan akses Production.
- ❌ Screenshot berbahasa Jerman (sekarang tampilan English).

## Catatan teknis

- Langganan tes Google Play dipercepat (5 menit per periode, berhenti otomatis setelah beberapa kali perpanjangan). Status Pro yang hilang saat uji sandbox itu normal.
- Pembelian di TestFlight selalu sandbox dan tidak ditagih.
- `react-native-purchases` dikunci di 11.1.1 karena SDK 12 tidak lagi mendukung CocoaPods.
- Checkpoint kode: branch `velyx/four-tabs-checkpoint` (commit `c0befb3`), belum di-merge ke `main`.
