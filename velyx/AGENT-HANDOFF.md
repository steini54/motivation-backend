# Handoff VELYX untuk agent baru

Pembaruan 10 Desember 2026, zona waktu Asia/Bangkok. Dokumen ini memberi konteks untuk melanjutkan pekerjaan dan mengecek kesiapan. Gunakan [PROGRESS.md](PROGRESS.md) untuk ringkasan, [tracker.html](tracker.html) untuk status per tugas, dan [INFRASTRUCTURE.md](INFRASTRUCTURE.md) untuk riwayat setup. Catatan infrastruktur memuat beberapa status historis. Utamakan hasil verifikasi terbaru di bawah ini.

## Titik masuk proyek

```powershell
Set-Location 'C:\Project\CV Generator Client\motivation-backend\velyx'
```

- `mobile/` adalah aplikasi Expo TypeScript. Jalankan perintah EAS dari folder ini. `mobile/app.json` dan `mobile/eas.json` menentukan identitas proyek dan profil build.
- `api/` adalah API Node.js untuk terjemahan dan akses pengguna. `api/native-billing.mjs` memverifikasi entitlement melalui RevenueCat. `supabase/` memuat perubahan database dan Edge Function.
- Repo induk juga memuat VitaGen dan service `motivation-backend`. Kerjakan dan deploy hanya target VELYX. Periksa `git status --short -- velyx` sebelum mengedit dan pertahankan pekerjaan yang sudah ada.
- Scope saat ini mencakup uji Android dan iOS, termasuk Internal Testing serta TestFlight. Publikasi publik kedua store tercatat sebagai scope terpisah. Untuk tugas audit kesiapan, gunakan langkah baca dan preflight lokal. Jalankan build cloud, submit, deploy, atau perubahan store sesuai otorisasi tugas yang sedang dikerjakan.

## Progres Thomas dan apa yang masih menghambat

| Tanggal | Progres Thomas | Status saat handoff |
| --- | --- | --- |
| 30 Nov | Menyiapkan akses Expo dan menyatakan sudah mengaktifkan Starter. Mengirim undangan Supabase. Database kemudian dipindahkan ke organisasi klien. | Organisasi Expo yang dipakai adalah `velyx`. Supabase produksi tetap memakai project ref `aofvxvzgwckbmmtkuruy`. Cek ref secara eksplisit karena ada koneksi Supabase untuk proyek lain pada mesin yang sama. |
| 2–5 Des | Menyiapkan Google Play Console dan memberi akses. Membeli Apple Developer Program, mengirim undangan App Store Connect, dan membantu verifikasi untuk signing iOS. | AAB Android sudah bisa dirilis lewat CLI. Apple team Thomas terhubung melalui EAS. Sertifikat distribusi dan provisioning profile dibuat dan pernah diverifikasi aktif. |
| 7 Des | Mengonfirmasi test transfer Google, membuat dan memberikan Apple In-App Purchase Key, lalu berhasil menambahkan rekening bank di App Store Connect. Apple menyatakan rekening dalam review menurut Thomas. | RevenueCat sudah mencatat In-App Purchase Key. Pembayaran Android berhasil di HP pada v4 menurut Deni. Hasil akhir review rekening Apple belum dikonfirmasi. |
| 9 Des | Mengisi dan mengirim dua dokumen pajak ke Apple. | Status **Paid Apps Agreement** masih belum terverifikasi. Status pengiriman dokumen berasal dari Thomas. |

**Blocker utama untuk validasi langganan iOS** adalah status Paid Apps Agreement yang belum terkonfirmasi **Active**. Cek status melalui **App Store Connect → Business → Agreements**. Deni meminta memakai Expo MCP atau EAS CLI untuk akses Apple karena browser belum login. Koneksi tersebut berhasil membaca build TestFlight, tetapi pemeriksaan yang tersedia tidak menampilkan status perjanjian, bank, atau pajak. Untuk status itu, minta konfirmasi singkat atau tangkapan layar baris perjanjian dari Thomas jika belum tersedia. [Panduan resmi Apple](https://developer.apple.com/help/app-store-connect/manage-agreements/view-agreements-status)

**Pekerjaan yang bisa berjalan paralel** adalah QA Android v5, preflight iOS, dan persiapan distribusi TestFlight untuk fitur inti saat build/submit diotorisasi. Per 10 Desember, TestFlight mengembalikan **0 build**. Akses submit berhasil dibaca, sedangkan upload, pemrosesan Apple, dan instalasi di iPhone masih harus dibuktikan.

## MCP yang digunakan

Penamaan tool bisa berbeda antar-sesi. Pilih koneksi sesuai target, lalu lakukan satu panggilan baca sebelum menyimpulkan aksesnya siap.

| MCP | Target dan fungsi | Langkah verifikasi |
| --- | --- | --- |
| Supabase khusus VELYX | Konfigurasi Codex CLI tersedia dengan nama `supabase-velyx`, project ref `aofvxvzgwckbmmtkuruy`. Supabase menangani Auth, database trial, dan Edge Function. | Gunakan `get_project_url` dan cocokkan hasil dengan `https://aofvxvzgwckbmmtkuruy.supabase.co` sebelum membaca database atau migrasi. Alias `supabase-velyx` terkonfirmasi menyasar ref yang benar di konfigurasi lokal. Jika tool alias tersebut belum muncul di sesi baru, cek `codex mcp list` dan gunakan kembali konfigurasi itu. Autentikasi ulang hanya jika diperlukan. |
| Supabase yang bernama `supabase` | **Proyek lain.** Pemeriksaan live pada 10 Desember mengembalikan host dengan ref `lhffsmzsebedcvazqwev`. | Jangan gunakan koneksi itu untuk VELYX. Koneksi plugin Supabase juga harus melalui pemeriksaan ref yang sama sebelum dipakai. |
| Expo | Pilih koneksi **Velyx**, organisasi `velyx`, proyek `@velyx/velyx`, ID `73b2ec9c-e227-4018-8766-fca401f649c7`. Gunakan untuk informasi build dan akses yang diekspos konektor. | Cocokkan organisasi dan ID. Jika `build_list` kembali memberi `Entity Not Authorized`, gunakan EAS CLI yang sudah terverifikasi. Jangan simpulkan daftar kosong dari organisasi lain sebagai status VELYX. |
| Railway | Project `athletic-perception` dengan ID `1fb8fb25-1338-4357-b475-8996913c4079`, environment `production`, service **`velyx-api`** dengan ID `37a929cf-a3bd-4491-aedb-85b198a6decb`. | Gunakan `describe_service` atau daftar deployment untuk menyaring service VELYX. Cocokkan dengan endpoint `https://velyx-api-production.up.railway.app/ready`. Pada 10 Desember endpoint melaporkan `ready`, `accessConfigured: true`, dan `nativeBillingConfigured: true`. |
| RevenueCat | MCP OAuth `revenuecat-velyx`, project ID API `proja5765d18`, slug dashboard `a5765d18`. Android `appfea985538a`, iOS `app084d2fdbad`, offering `velyx`, paket Monthly, entitlement `velyx_pro`. | `list_apps` berhasil pada 10 Desember. Android punya kredensial Play, iOS punya In-App Purchase Key. Pada record iOS, `app_store_connect_api_key_configured` bernilai `false`. Ini field di RevenueCat. Kunci submit Apple yang disimpan EAS sudah terbukti dapat membaca App Store Connect secara terpisah. `list_products` khusus iOS terakhir kosong pada 9 Desember. |
| Resend | MCP `resend` dan integrasi SMTP Supabase, pengirim `no-reply@velyx.syntext.ch`. DNS domain pengirim berada di hosttech pada zona klien `syntext.ch`. | Domain pernah terverifikasi. Email signup dan reset pernah `delivered` ke penerima uji Resend. Cek ulang domain via tool baca dan bedakan hasil itu dari uji tautan email di perangkat. |

Billing mobile memakai **Google Play Billing dan StoreKit melalui RevenueCat**. Stripe bukan jalur pembayaran untuk build Android atau iOS ini. Untuk AI, service VELYX memakai `VELYX_GEMINI_MODEL`. Konfigurasi yang dicatat adalah `gemini-3.5-flash`, dengan uji sebelumnya melaporkan Google menyajikan `gemini-3.6-flash` untuk ID itu. Service lama memakai `GEMINI_TEXT_MODEL=gemini-2.5-flash` secara terpisah.

## CLI dan pemeriksaan yang bisa diulang

### Expo EAS CLI dan App Store Connect

Identitas iOS adalah bundle `com.velyx.translator`, App Store Connect App ID `6842947039`, Apple team `UY6NFGUF55` milik Thomas. Key **VELYX Expo** terkelola pada EAS dipakai untuk pembacaan status submit. Signing iOS menggunakan sertifikat distribusi dan provisioning profile Apple yang sudah dibuat pada team tersebut. Status submit dan signing adalah dua pemeriksaan terpisah.

```powershell
Set-Location 'C:\Project\CV Generator Client\motivation-backend\velyx\mobile'
eas whoami
eas submit:status --platform ios --profile testflight --json --non-interactive
eas build:list --platform ios --limit 5 --json --non-interactive
npm run typecheck
npx expo install --check
```

Hasil terbaru `submit:status` pada 10 Desember cocok dengan App ID `6842947039` dan `testFlightBuilds: []`. Jika diperlukan, cek bahwa signing terkelola untuk bundle yang sama masih aktif sebelum build. Profil `testflight` memakai distribusi store dan auto-increment. Profil Android `production` menghasilkan AAB. Profil `preview` menghasilkan APK untuk sideload. Untuk submit iOS yang diotorisasi, identifikasi dulu build yang selesai dan gunakan ID build tersebut pada profil `testflight`. [Panduan EAS Submit iOS](https://docs.expo.dev/submit/ios/)

### Railway CLI

```powershell
railway whoami
railway status --project 1fb8fb25-1338-4357-b475-8996913c4079 --environment production
Invoke-RestMethod 'https://velyx-api-production.up.railway.app/ready' |
  Select-Object status,accessConfigured,nativeBillingConfigured
```

Pastikan targetnya `velyx-api`. Daftar variabel production boleh dicek berdasarkan nama atau keberadaan. Simpan nilai secret di Railway. Readiness berstatus siap menunjukkan konfigurasi backend tersedia. Hasil transaksi dan akses Pro tetap harus diverifikasi melalui akun yang melakukan uji pembelian.

### Google Play Console CLI

Tool yang terpasang adalah `gplay` versi 1.1.0 dari `tamtom/play-console-cli`. Profil `velyx` menggunakan service account `gplay-velyx-cli@velyx-play-billing.iam.gserviceaccount.com`. Deni sudah mengonfirmasi akses Admin untuk service account tersebut dan CLI sudah berhasil membaca serta merilis track Internal Testing. Service account ini terpisah dari `revenuecat-play` yang dipasang di RevenueCat. Developer ID Play Console `4796105063312392076`, app ID `4971976251259090142`, Android package `com.velyx.translator`.

```powershell
$gplay = Join-Path $env:LOCALAPPDATA 'gplay/bin/gplay.exe'
& $gplay --profile velyx status --package com.velyx.translator
& $gplay --profile velyx subscriptions get --package com.velyx.translator --product-id velyx_pro_monthly
```

- Pada 10 Desember, track `internal` berisi **VELYX v5**, `versionCode 5`, status `completed`. Track production kosong. [Build Expo v5](https://expo.dev/accounts/velyx/projects/velyx/builds/f06e6c10-5fb0-416c-95d5-c8612d930f33)
- Langganan bulanan Play memakai produk `velyx_pro_monthly`, base plan `monthly`, dan ID RevenueCat `velyx_pro_monthly:monthly`. Wilayah yang sudah dicek adalah Indonesia Rp37.000, Jerman €2, dan AS US$2 per bulan.
- Jalur rilis yang terbukti berhasil adalah EAS menghasilkan AAB, lalu `gplay` membuat edit, mengunggah AAB, memverifikasi version code, memperbarui track `internal`, melakukan validate dan commit, lalu mengecek status lagi. Profil EAS Submit Android `internal` lokal masih disetel sebagai `draft`. Gunakan satu jalur submit per build agar edit dan version code tidak bertabrakan.
- **Internal Testing** dan **License testing** terpisah. `gplay` bisa membaca status track. Status akun di daftar License testing belum terverifikasi melalui CLI. Untuk uji tanpa tagihan, pakai akun Google license tester dan pastikan checkout menunjukkan kartu uji. [Panduan uji Google Play Billing](https://developer.android.com/google/play/billing/test)

### Codex CLI dan Google Cloud CLI

- `codex mcp list` dan `codex mcp get supabase-velyx` membantu menemukan koneksi yang sudah tersimpan. `codex mcp login supabase-velyx` hanya bila sesi yang dibutuhkan belum terautentikasi. Setelah itu uji dengan tool MCP `get_project_url`. Jangan cetak konfigurasi lengkap yang mungkin memuat header.
- `gcloud` tersedia untuk diagnosis project `velyx-play-billing` dan service account. Gunakan project eksplisit agar tidak bergantung pada project aktif akun Deni. Setup Google Play Developer API, Developer Reporting, dan Pub/Sub sudah tercatat. Cek dahulu resource yang ada sebelum membuat ulang akun, project, topik, atau key.
- Simpan kredensial di tempat semula. JSON service account CLI berada di luar repo. Key Apple dan secret backend tetap di penyimpanan terkelola. Jangan menaruh nilai token, private key, sandi, atau kode verifikasi di handoff, terminal output, atau arsip EAS.

## Urutan audit kesiapan untuk agent baru

1. **Target dan akses.** Cocokkan folder, Expo project ID, kedua app store, Supabase ref, Railway service, dan RevenueCat project. Cek akses melalui operasi baca. Laporkan hasil per alat dan sebutkan koneksi yang benar-benar berhasil dipakai.
2. **Android.** Cek track internal lalu uji v5 dari Google Play dengan akun tester. Dengan akun yang sudah Pro, halaman harus menampilkan status aktif dan **Kelola langganan** tanpa tombol **Subscribe**. Pembelian baru yang terkonfirmasi harus menampilkan pop-up **Welcome to VELYX Pro!**. Uji restore, batal atau kedaluwarsa, dan pastikan backend memberikan akses terjemahan yang sesuai. Yang terbukti di perangkat sejauh ini adalah pembelian di v4 menurut Deni. Perilaku v5 di perangkat masih perlu dicatat.
3. **iOS dan TestFlight.** Cek hasil EAS, signing, dan preflight lokal. Setelah build dan submit diotorisasi, verifikasi build selesai, tampil pada TestFlight, lolos pemrosesan dan pertanyaan export compliance bila muncul, serta tersedia ke grup tester yang disetujui. Uji fitur inti di iPhone.
4. **Langganan iOS.** Konfirmasi Paid Apps Agreement **Active** dari Thomas atau bukti langsung yang tersedia. Cek apakah produk sudah ada di App Store Connect, lalu cek listing produk di RevenueCat agar tidak membuat duplikat. Lanjutkan konfigurasi produk bulanan, offering, entitlement, dan uji sandbox beli serta restore ketika prasyaratnya tersedia. Gunakan persetujuan dan harga yang berlaku untuk tugas tersebut.
5. **QA fitur inti dan store.** Uji signup, tautan konfirmasi, reset sandi, login/logout, trial tamu, mikrofon, input teks, Sprechschrift, dan alur hapus akun produksi dengan akun uji. Untuk persiapan pengajuan store, lihat langkah deklarasi data, privasi, dan penghapusan akun di [INFRASTRUCTURE.md](INFRASTRUCTURE.md).
6. **Catat bukti.** Perbarui [PROGRESS.md](PROGRESS.md) dan [tracker.html](tracker.html) setelah ada perubahan terverifikasi. Cantumkan tanggal, platform, versi, jalur pengujian, hasil sebenarnya, serta hal yang masih memerlukan Thomas atau Deni.
