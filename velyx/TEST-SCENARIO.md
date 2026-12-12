# Skenario testing VELYX

Untuk **Android v10** dan **iOS build 7**. Nama tombol ditulis dalam bahasa Inggris, sesuai setelan app kamu. Waktu yang dibutuhkan sekitar 45 menit di Android, lalu 15 menit di iPhone.

## Persiapan

1. **Siapkan dua perangkat.** HP menjalankan VELYX. Laptop membuka [Google Translate](https://translate.google.com) sebagai "orang yang bicara".
2. **Cara memutar kalimat:** salin kalimat tes ke kotak kiri Google Translate, pilih bahasanya, lalu klik ikon speaker. Dekatkan HP sekitar 20–30 cm dari speaker laptop.
3. **Urutan rekam:** ketuk mic di VELYX, putar suara di laptop, tunggu sampai selesai, lalu ketuk stop.
4. **Pakai akun tester** yang sama di VELYX dan di Play Store.
5. **Ikuti urutannya.** Bagian B butuh kuota gratis yang belum habis, jadi kerjakan sebelum upgrade.

Suara Google Translate sangat jelas. Kalau sebuah kalimat lolos, coba ulangi satu atau dua kalimat dengan suaramu sendiri supaya mendekati pemakaian nyata.

## A. Revisi tampilan

| # | Yang dilakukan | Hasil yang benar | OK? |
|---|---|---|---|
| A1 | Phrasebook → Situations → Café | Tombol **Back** kecil, di kiri, dan ada jarak dari garis atas | ☐ |
| A2 | Gulir daftar ke bawah, lalu buka satu frasa | Halaman frasa mulai dari atas | ☐ |
| A3 | Account → kartu Membership | Kuota berbentuk pil dan bisa digeser ke samping. Italian, French, dan English tertulis lengkap | ☐ |
| A4 | Lihat **Restore purchases** dan **Refresh status** | Ukuran kedua ikon sama dan teksnya sejajar | ☐ |
| A5 | Pindah ke Translate lalu kembali ke Account, ulangi 3 kali | Status langsung tampil, tanpa loading berulang | ☐ |
| A6 | Keluar ke home HP, lalu buka app lagi di tab Account | Status tetap tampil dan tombol tetap bisa ditekan | ☐ |
| A7 | Ketuk **Upgrade to Pro** | Halaman Pro gelap dengan aksen emas, harga, dan tombol **Go Pro now** | ☐ |

## B. Pengguna gratis

Kuotanya 2 kalimat per pasangan bahasa. Kedua arah, serta tab Translate dan Conversation, memakai kuota yang sama.

| # | Arah dan cara | Kalimat | Hasil yang diharapkan | OK? |
|---|---|---|---|---|
| B1 | German → Italian, **Speak** | `Entschuldigung, wo ist der nächste Bahnhof?` | "Permisi, di mana stasiun terdekat?" Contoh: *Scusi, dov'è la stazione più vicina?* **Ketuk Save.** | ☐ |
| B2 | Italian → German, **Type** | `Vorrei prenotare un tavolo per due persone.` | "Saya ingin memesan meja untuk dua orang." Contoh: *Ich möchte einen Tisch für zwei Personen reservieren.* | ☐ |
| B3 | Buka Account | – | Pil Italian menunjukkan **0 of 2** | ☐ |
| B4 | German → Italian, **Type** | `Guten Morgen!` | Tidak diterjemahkan. Halaman Pro muncul dengan pesan kuota habis | ☐ |

Kalau kuota Italian sudah terpakai sebelum tes, B1 atau B2 akan langsung memunculkan halaman Pro. Itu benar, jadi lanjut ke bagian C dan ulangi B1–B2 setelah Pro aktif.

## C. Upgrade ke Pro

| # | Yang dilakukan | Hasil yang benar | OK? |
|---|---|---|---|
| C1 | Ketuk **Go Pro now**, lalu batalkan di jendela Play | Kembali ke halaman Pro, tanpa pop-up sukses | ☐ |
| C2 | Ketuk lagi. Pastikan jendela Play menandai ini sebagai **pembelian tes**, lalu selesaikan | Pop-up **Welcome to VELYX Pro!** muncul | ☐ |
| C3 | Ketuk **Let's go** | Pop-up dan halaman Pro tertutup. Account menampilkan **VELYX Pro active** | ☐ |
| C4 | Tutup app sepenuhnya, lalu buka lagi | Status tetap Pro | ☐ |

> **Jangan lanjutkan C2 kalau Play tidak menyebut pembelian tes.** Itu berarti uang sungguhan akan terpotong.
>
> Langganan tes Google diperpanjang tiap 5 menit dan berakhir sendiri setelah sekitar 30 menit. Kerjakan bagian D dan E segera setelah C. Kalau status kembali Free, itu normal dan kamu bisa membeli lagi.

## D. Translate dengan Pro

Semua memakai mode **Speak**. Catat waktu dari ketuk stop sampai hasil muncul. Targetnya sekitar 2–5 detik di Wi-Fi.

| # | Arah | Kalimat untuk diputar | Yang harus benar | Detik | OK? |
|---|---|---|---|---|---|
| D1 | French → German | `Je suis allergique aux noix. Est-ce qu'il y en a dans ce plat ?` | Alergi kacang (*Nüsse*) dan pertanyaan soal hidangan ini. **Ketuk Save.** | | ☐ |
| D2 | German → French | `Ich möchte am Freitag um halb neun einen Tisch für vier Personen.` | Jumat, **setengah sembilan (8.30)**, empat orang. Bukan 9.30 | | ☐ |
| D3 | English → German | `We don't want to leave before ten o'clock tomorrow.` | Kata **tidak** tetap ada, jam 10, besok | | ☐ |
| D4 | German → English | `Das Zimmer kostet hundertfünfundzwanzig Franken pro Nacht, ohne Frühstück.` | **125 franc**, per malam, **tanpa** sarapan | | ☐ |

Di tiap hasil, cek juga:

- "You said" sama dengan kalimat yang diputar.
- Panduan pengucapan ada dan mencakup seluruh kalimat.
- **Copy** menyalin terjemahan, dan **Show** membuka teks besar satu layar.

## E. Conversation

Buka tab Conversation. Atur **My language: German** dan **Other person: Italian**, mode **Speak**. Ceritanya, kamu tamu berbahasa Jerman di restoran Italia.

| # | Tombol | Kalimat untuk diputar | Artinya | OK? |
|---|---|---|---|---|
| E1 | **I speak** | `Guten Abend, haben Sie noch einen Tisch frei?` | Selamat malam, masih ada meja kosong? | ☐ |
| E2 | **They speak** | `Sì, ma solo fino alle nove. Va bene per voi?` | Ya, tapi hanya sampai jam sembilan. Tidak apa-apa? **Ketuk Save.** | ☐ |
| E3 | **I speak** | `Ja, das passt. Was empfehlen Sie heute?` | Ya, cocok. Apa yang Anda sarankan hari ini? | ☐ |
| E4 | **They speak** | `Oggi abbiamo il risotto ai funghi, costa diciotto euro.` | Hari ini ada risotto jamur, harganya 18 euro | ☐ |
| E5 | **I speak** | `Gut, aber bitte ohne Käse, ich vertrage keine Milch.` | Baik, tapi tanpa keju, saya tidak tahan susu. **Ketuk Save.** | ☐ |
| E6 | Help phrases → **Slower?** | – | Kalimat bantuan langsung muncul, tanpa loading | ☐ |

Tombol Save hanya ada di giliran **terbaru**, jadi simpan E2 dan E5 sebelum lanjut ke giliran berikutnya.

| # | Yang dilakukan | Hasil yang benar | OK? |
|---|---|---|---|
| E7 | Lihat **Earlier turns** | Giliran lama ada, urut dari yang terbaru, dan label Me/Them tidak tertukar | ☐ |
| E8 | Pindah ke tab lain lalu kembali | Percakapan masih ada | ☐ |
| E9 | Ganti ke mode **Type**, ketuk **They speak**, kirim `Buon appetito!` | Diterjemahkan ke Jerman | ☐ |
| E10 | Ketuk **Restart conversation** | Daftar kosong, tetapi frasa yang disimpan tetap ada di Phrasebook | ☐ |

**Isi percakapan sengaja tidak disimpan ke database.** Kalau app ditutup, percakapan hilang. Yang tersimpan permanen hanya kalimat yang kamu Save.

## F. Phrasebook dan data

Pertama, simpan satu frasa siap pakai: Phrasebook → Situations → pilih **English** → Café → *Die Rechnung, bitte.* → **Save**.

Di Phrasebook → Saved sekarang harus ada lima frasa baru ini:

| Asal | Kalimat asal | OK? |
|---|---|---|
| Translate (B1) | Entschuldigung, wo ist der nächste Bahnhof? | ☐ |
| Translate (D1) | Je suis allergique aux noix… | ☐ |
| Conversation (E2) | Sì, ma solo fino alle nove… | ☐ |
| Conversation (E5) | Gut, aber bitte ohne Käse… | ☐ |
| Situations | Die Rechnung, bitte. | ☐ |

| # | Yang dilakukan | Hasil yang benar | OK? |
|---|---|---|---|
| F1 | Buka E5, ketuk **Pin**, lalu kembali | E5 pindah ke paling atas dengan ikon pin | ☐ |
| F2 | Buka *Die Rechnung, bitte.*, ketuk **Delete**, lalu ketuk sekali lagi | Frasa itu hilang, sisanya empat | ☐ |
| F3 | Sign out, lalu buka Phrasebook | Frasa akunmu tidak terlihat sebagai tamu | ☐ |
| F4 | Sign in lagi | Empat frasa kembali, E5 tetap di atas | ☐ |
| F5 | Hapus app, instal lagi, lalu sign in | Empat frasa kembali dari database | ☐ |
| F6 | Aktifkan mode pesawat, buka Phrasebook | Frasa tetap bisa dibaca | ☐ |

**Berhenti setelah F2 dan kabari Claude.** Datanya bisa dicek langsung di database: jumlah frasa, asalnya (`translate` atau `conversation`), dan status pin.

## G. Kondisi bermasalah

| # | Yang dilakukan | Hasil yang benar | OK? |
|---|---|---|---|
| G1 | Rekam 3 detik tanpa bicara | Pesan tidak ada suara yang terdeteksi | ☐ |
| G2 | Mode pesawat, kirim kalimat teks | Pesan koneksi gagal dan tombol coba lagi | ☐ |
| G3 | Matikan mode pesawat, ketuk coba lagi | Kalimat yang sama berhasil diterjemahkan | ☐ |
| G4 | Mulai merekam, lalu pindah tab | Rekaman berhenti dan tidak ada hasil nyasar | ☐ |
| G5 | Biarkan rekaman berjalan | Berhenti sendiri di detik ke-30 | ☐ |

## H. Account

| # | Yang dilakukan | Hasil yang benar | OK? |
|---|---|---|---|
| H1 | Ganti nama tampilan, tutup app, buka lagi | Nama baru tetap ada | ☐ |
| H2 | App language → **Deutsch** | Semua tab berubah ke bahasa Jerman dan tidak ada teks terpotong | ☐ |
| H3 | Kembalikan ke **English**, tutup app, buka lagi | Persetujuan AI tidak ditanyakan lagi | ☐ |
| H4 | **Restore purchases** saat Pro aktif | Status tetap Pro, tanpa pesan error | ☐ |

Jangan coba **Delete account** dengan akun ini karena datanya hilang permanen. Pakai akun baru kalau ingin mengetesnya.

## I. Ulangi di iPhone

Pasang build 7 dari TestFlight, lalu ulangi bagian yang paling mungkin berbeda dari Android:

- **A1–A7** untuk tampilan.
- **F4** untuk memastikan frasa dari Android muncul di iPhone dengan akun yang sama.
- **D1** dan **E1–E2** untuk mic iPhone.
- **C1–C3** untuk pembayaran. Pembelian lewat TestFlight tidak memotong uang. Kerjakan saat status akun Free, karena Pro dari Android juga berlaku di iPhone.

## Cara melapor

Untuk tiap masalah, kirim nomor tes (misalnya `D2`), HP yang dipakai, dan screenshot. Untuk terjemahan yang salah, sertakan teks "You said" supaya ketahuan salahnya di pendengaran atau di terjemahan.
