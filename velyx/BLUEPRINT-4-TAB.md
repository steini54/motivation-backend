# Blueprint dan task list VELYX empat tab

VELYX membuka langsung ke penerjemah. Pengguna bisa menerjemahkan satu kalimat, memakai satu HP untuk percakapan bergantian, membuka kembali kalimat yang berguna, dan mengelola akun dalam empat tab. Sprechschrift tetap menjadi bagian utama dari hasil.

Dokumen ini berisi rancangan pengembangan. Centang tugas setelah kriteria penerimaannya terbukti. Status build dan pekerjaan dari order awal tetap dicatat di [PROGRESS.md](PROGRESS.md) dan [tracker.html](tracker.html).

## Navigasi

| Urutan | Label Indonesia | Label Jerman | Label Inggris | Fungsi |
| --- | --- | --- | --- | --- |
| 1 | Terjemahkan | Übersetzen | Translate | Layar awal untuk satu kalimat suara atau teks |
| 2 | Percakapan | Gespräch | Conversation | Terjemahan dua arah dengan giliran yang jelas |
| 3 | Buku Frasa | Phrasenbuch | Phrasebook | Kalimat yang disimpan dan frasa siap pakai |
| 4 | Akun | Konto | Account | Profil, bahasa aplikasi, keamanan, dan langganan |

Label Indonesia dipakai untuk menjelaskan rancangan ini. Aplikasi tetap memakai Jerman sebagai bahasa bawaan dan menyediakan Inggris. Gunakan ikon dan label di setiap tab, dengan status aktif yang terbaca tanpa mengandalkan warna. Jadikan navigasi bertahan saat pengguna berpindah tab. Sembunyikan bar saat layar penuh, alur autentikasi, atau keyboard menutupi ruang kerja. Tombol kembali Android lebih dulu menutup keyboard atau tampilan detail, lalu kembali ke halaman asal. Menutup layar penuh dan alur login mengembalikan pengguna ke tab yang membukanya.

Bahasa aplikasi dan bahasa terjemahan tetap terpisah. Pasangan yang didukung adalah Jerman ↔ Italia, Jerman ↔ Prancis, dan Jerman ↔ Inggris.

## Alur tiap halaman

### 1. Terjemahkan

**Buka aplikasi → pilih arah bahasa → pilih Suara atau Teks → kirim → lihat hasil → salin, simpan, atau tunjukkan.**

- Gunakan pemilih sumber dan tujuan serta tombol tukar arah. Pertahankan pilihan terakhir sepanjang sesi dan gunakan Jerman → Italia sebagai bawaan.
- Mode suara memakai tindakan mulai dan berhenti yang sudah ada, dengan indikator durasi hingga 30 detik. Jika izin mikrofon ditolak, tampilkan petunjuk dan sediakan jalur teks. Gunakan persetujuan pemrosesan AI yang sudah ada sebelum mengirim audio atau teks.
- Tampilkan tiga bagian hasil. Beri penekanan visual pada **Sprechschrift** agar mudah dibaca saat berbicara. Tombol **Salin** menyalin terjemahan. **Simpan** menyimpan ketiga bagian ke Buku Frasa. **Tunjukkan layar** membuka terjemahan ukuran besar dengan label bahasa dan tombol kembali.
- Jika koneksi atau layanan gagal, pertahankan draft yang masih ada dan tampilkan tindakan coba lagi. Setelah kembali dari tab lain, tampilkan hasil terakhir pada sesi yang sama.

**Selesai saat** pengguna bisa menyelesaikan alur suara dan teks, membuka hasil ukuran besar, dan menemukan kalimat yang disimpan di Buku Frasa.

### 2. Percakapan

**Pilih bahasa saya dan bahasa lawan bicara → pilih giliran → bicara atau ketik → lihat hasil → serahkan giliran atau pakai frasa bantuan.**

1. Tampilkan dua tindakan besar **Saya bicara** dan **Lawan bicara**. Arah bahasa terlihat di dekat tindakan, misalnya **Jerman → Italia** saat pengguna berbicara dan **Italia → Jerman** saat lawan bicara berbicara.
2. Untuk uji pertama, tiap giliran memakai satu input dan satu hasil. Setelah hasil muncul, pengguna menekan tindakan untuk giliran berikutnya. Tampilkan giliran terakhir secara menonjol dan simpan giliran sebelumnya di layar selama sesi aktif.
3. Saat hasil ditujukan ke lawan bicara, tampilkan terjemahan ukuran besar dan Sprechschrift yang mengikuti bahasa pembacanya. Saat menerjemahkan balasan lawan bicara, jadikan hasil dalam bahasa pengguna bagian utama.
4. Sediakan tiga tombol bantuan **Bisa ulangi?**, **Bisa lebih pelan?**, dan **Tolong tuliskan.** Ambil frasa dari paket bawaan sesuai arah bahasa, tampilkan terjemahan dan Sprechschrift, dan izinkan penyimpanan ke Buku Frasa.
5. Jika kuota habis, buka paywall yang sama dengan tab Terjemahkan. Saat pengguna kembali, pertahankan giliran dan hasil sebelumnya selama sesi masih aktif. Pengguna dapat memulai ulang sesi. Bersihkan sesi percakapan saat logout atau berganti akun.

**Selesai saat** dua orang bisa bergantian pada satu HP dengan arah yang benar, tanpa rekaman bersamaan, dan mendapat jalur pemulihan ketika izin, jaringan, atau kuota menghalangi giliran.

### 3. Buku Frasa

**Buka Buku Frasa → pilih Tersimpan atau Situasi → buka kalimat → baca, salin, tunjukkan, atau sematkan.**

- **Tersimpan** berisi kalimat yang sengaja disimpan dari kedua tab. Tampilkan kalimat asli, pasangan bahasa, terjemahan, dan Sprechschrift. Pengguna bisa menyematkan atau menghapus item. Jika daftar kosong, arahkan pengguna ke Terjemahkan untuk menyimpan kalimat pertama.
- **Situasi** memuat paket awal **Kafe**, **Hotel**, dan **Transportasi**. Gunakan frasa terkurasi yang bisa langsung dibuka dan dibaca. Tampilkan bahasa yang tersedia pada tiap paket. Prioritaskan isi Jerman ↔ Italia untuk demo pertama, lalu lengkapi tiga bahasa tujuan yang sudah didukung. Cek Sprechschrift pada setiap arah sebelum paket ditandai siap.
- Baca paket bawaan dan kalimat tersimpan secara offline. Penyimpanan lokal dilakukan saat pengguna mengetuk **Simpan**. Pisahkan koleksi lokal tamu dan tiap akun agar isi akun sebelumnya tidak muncul setelah pergantian pengguna. Sesi percakapan biasa tidak masuk ke buku frasa secara otomatis.

**Selesai saat** pengguna bisa menyimpan, menyematkan, menyalin, dan menghapus frasa. Entri tetap ada setelah aplikasi ditutup, bisa dibaca offline, dan koleksi akun lain tidak muncul pada perangkat yang sama.

### 4. Akun

**Buka Akun → lihat status → kelola akses, profil, keamanan, atau preferensi.**

- **Tamu** bisa melihat kuota gratis dan memilih **Masuk** atau **Daftar**. Pilihan bahasa aplikasi tetap tersedia.
- **Pengguna login** melihat email dan kartu **VELYX Pro**. Gunakan kembali alur ganti sandi, keluar, dan hapus akun. Tambahkan **nama tampilan** setelah navigasi serta alur akun yang sudah ada stabil. Email tetap digunakan untuk login.
- **Gratis** menampilkan kuota dan tombol **Upgrade**. **Pro aktif** menampilkan status aktif dan **Kelola langganan**. Sediakan **Pulihkan pembelian** pada bagian langganan. Saat status sedang dicek atau pembayaran tertunda, tampilkan status yang sesuai dan cegah checkout ganda.
- Pengguna yang masuk dari paywall kembali ke konteks semula. Uji tautan konfirmasi email dan reset sandi dari notifikasi atau browser sampai ke layar yang benar. Tautkan kebijakan privasi dari halaman Akun.

**Selesai saat** tamu bisa masuk dan kembali ke tab asal. Pengguna gratis dan Pro melihat tindakan yang sesuai. Pengaturan bahasa, keamanan, dan langganan yang sudah ada tetap berfungsi setelah pindah halaman.

## Keputusan teknis untuk versi pertama

- Tambahkan kerangka navigasi di aplikasi Expo. Pertahankan pengelolaan sesi Supabase dan callback email yang sudah ada. Ekstrak pemilih bahasa, input suara/teks, kartu hasil, dan tampilan teks besar menjadi komponen yang dapat dipakai oleh dua layar terjemahan.
- Arahkan Terjemahkan dan Percakapan ke layanan terjemahan serta pemeriksaan kuota yang sama. Pertahankan kuota yang sekarang diterapkan, yaitu dua kalimat per pasangan bahasa dengan kedua arah berbagi kuota. Membaca frasa bawaan, menyalin, dan membuka hasil yang tersimpan tidak memanggil API terjemahan.
- Gunakan satu pengelola rekaman atau lepaskan perekam ketika layar kehilangan fokus. Hindari hasil masuk ke giliran yang salah dengan mengaitkan permintaan pada giliran yang mengirimnya. Saat berganti tab selama merekam, hentikan atau batalkan rekaman secara jelas dan bersihkan berkas sementara.
- Simpan buku frasa secara lokal. Entri mencakup ID, sumber, tujuan, teks asli, terjemahan, Sprechschrift, waktu simpan, dan status sematan. Persetujuan AI, logout, pemisahan data akun, dan alur hapus akun perlu diuji terhadap penyimpanan baru. Aksi hapus akun juga harus menghapus koleksi lokal milik akun itu.
- Pertahankan RevenueCat, billing native, Supabase Auth, dan gateway Railway yang sudah dipakai. Untuk tahap awal, paket frasa bawaan dan penyimpanan lokal tidak memerlukan migrasi database. Cara menyimpan nama tampilan diputuskan setelah memeriksa struktur profil Supabase yang ada.
- Validasi ukuran tombol, pembaca layar, kontras, ukuran teks dinamis, tata letak layar kecil, keyboard, dan tampilan Jerman serta Inggris. Untuk TestFlight dan Google Play Internal Testing, gunakan konfigurasi pembelian yang sesuai dengan masing-masing jalur uji.

## Status implementasi (10 Desember 2026)

Kode P0 dan P1 sudah ditulis dan tinggal diuji di HP. Centang di task list baru diisi setelah uji perangkat membuktikan kriterianya.

- **Navigasi:** empat tab (`mobile/src/TabBar.tsx`, `mobile/App.tsx`). Tab awal Übersetzen, label Jerman/Inggris, ikon terisi dan penanda atas untuk tab aktif. Bar disembunyikan saat keyboard terbuka. Tombol kembali Android menutup detail lebih dulu, lalu kembali ke Übersetzen. Tab yang sedang dibuka tetap bertahan setelah login.
- **Terjemahkan:** `screens/TranslateScreen.tsx`. Sprechschrift ditonjolkan, ditambah aksi Kopieren, Speichern, dan Zeigen (layar teks besar). Draft dan hasil tetap ada saat berpindah tab. Rekaman dibatalkan saat pindah tab.
- **Percakapan:** `screens/ConversationScreen.tsx`. Tombol Ich spreche / Gegenüber spricht dengan arah bahasa otomatis dan satu permintaan aktif. Hasil terikat ke ID giliran. Ada tiga frasa bantuan dari paket bawaan. Saat kuota habis, paywall yang sama terbuka dan giliran bisa dicoba lagi. Sesi direset saat ganti akun.
- **Buku Frasa:** `phrasebook.ts` (file JSON lokal per tamu/akun, dihapus bersama hapus akun) dan `screens/PhrasebookScreen.tsx`. Ada bagian Tersimpan (sematkan, hapus dua ketuk, salin, tunjukkan) dan Situasi (Café, Hotel, Unterwegs untuk IT/FR/EN, offline). Isi paket ada di `phrasePacks.ts`; Sprechschrift-nya perlu dicek penutur asli sebelum rilis.
- **Akun:** `screens/AccountScreen.tsx`. Ada tampilan tamu, Gratis (kuota + Upgrade), Pro aktif, dan pembayaran tertunda. Kelola langganan dan Pulihkan pembelian tetap ada, begitu juga bahasa aplikasi, ganti sandi, keluar, hapus akun, cabut persetujuan AI, dan kebijakan privasi. Nama tampilan disimpan di `user_metadata.display_name` Supabase Auth, tanpa migrasi. Form login/daftar/reset tetap di `AccountGate.tsx` sebagai layar penuh.
- **Bersama:** `useBilling.ts` (logika billing lama, dipindahkan apa adanya), `useVoiceInput.ts` (satu perekam untuk seluruh app), dan `translation.ts` (API dan kuota yang sama untuk kedua tab).

## Task list

### P0 — Mulai dari navbar, Terjemahkan, dan Akun

- [ ] Petakan titik masuk sesi, callback email, paywall, dan layar pengaturan yang sudah ada. Catat perilaku yang harus dipertahankan.
- [ ] Tambahkan empat tab, label Jerman/Inggris, safe area, dan perilaku kembali Android. Set **Terjemahkan** sebagai tab awal.
- [ ] Pindahkan fungsi akun yang sudah tersedia ke tab **Akun**. Bedakan tampilan tamu, Gratis, Pro aktif, dan pembayaran tertunda.
- [ ] Rapikan layar **Terjemahkan**. Tambahkan penekanan visual Sprechschrift serta tindakan **Salin** dan **Tunjukkan layar**. Pasang tindakan **Simpan** bersamaan dengan penyimpanan lokal di P1.
- [ ] Verifikasi navigasi dengan tamu dan pengguna login. Cek login dari paywall, jalur reset sandi, pergantian bahasa, dan pemulihan draft saat berpindah tab.

### P1 — Fitur pembeda yang siap dicoba di HP

- [ ] Buat penyimpanan lokal untuk Buku Frasa, aksi **Simpan/Sematkan/Hapus**, serta pemisahan koleksi tamu dan akun.
- [ ] Hubungkan aksi **Simpan** dari hasil Terjemahkan dan Percakapan. Tambahkan tampilan detail frasa untuk membaca, menyalin, dan memperlihatkannya ke orang lain.
- [ ] Buat alur **Percakapan** dengan tombol giliran, arah otomatis, suara/teks, dan hasil per giliran. Pertahankan satu permintaan terjemahan aktif pada satu waktu.
- [ ] Isi frasa bantuan dan paket **Kafe**, **Hotel**, serta **Transportasi**. Mulai dari Italia untuk demo, lalu lengkapi bahasa yang didukung sebelum rilis fitur ini.
- [ ] Uji alur utama di HP pada pasangan Jerman–Italia. Lanjutkan ke pasangan Prancis dan Inggris, termasuk arah balik, izin mikrofon ditolak, jaringan gagal, kuota habis, dan akses Pro.
- [ ] Uji data lokal saat aplikasi ditutup, offline, dan berganti akun. Uji pembelian serta restore dengan build pengujian pada kedua platform sebelum menyatakan alur akun selesai.

### P2 — Setelah alur utama stabil

- [ ] Tambahkan nama tampilan dan validasi penyimpanannya. Pertahankan email sebagai identitas login.
- [ ] Uji kegunaan pencarian dan filter bahasa di Buku Frasa setelah jumlah frasa bertambah.
- [ ] Pertimbangkan paket **Apotek** dan pilihan respons **Singkat**, **Sopan**, atau **Minta klarifikasi** setelah ada masukan dari pengujian. Pilihan respons dinamis perlu penilaian kualitas bahasa dan biaya tambahan sebelum masuk ke build.

## Target demo pertama

Pengguna Jerman membuka **Percakapan** dan memilih Italia. Ia mengucapkan pesanan kopi, melihat Sprechschrift, lalu menunjukkan terjemahan dalam huruf besar kepada barista. Barista menggunakan giliran lawan bicara. Pengguna memahami balasannya, memilih **Bisa ulangi?**, lalu menyimpan kalimat yang berguna ke **Buku Frasa**. Terakhir, pengguna membuka **Akun** untuk melihat kuota atau status Pro.

Urutan implementasi dimulai dari **kerangka empat tab → Terjemahkan dan Akun → Buku Frasa lokal → Percakapan dan paket situasi → pengujian perangkat**. Demo pertama membuktikan manfaat perpindahan antartab sekaligus fungsi utama Sprechschrift.
