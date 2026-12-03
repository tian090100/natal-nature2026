# Kas Natal NATURE 2026

Web kas panitia Natal NATURE dengan login bendahara mandiri, arsip bukti transfer, OCR foto di browser, pemasukan, pengeluaran, saldo kas, laporan CSV, dan laporan publik hanya baca.

## Halaman

- `/laporan`: laporan panitia privat sesuai struktur Google Sheets; ringkasan global, rekap PIC, iuran anggota beserta cicilan, pencairan proposal, rincian Natua-tua, pengeluaran, dan buku kas. Tersedia unduh Excel enam tab serta cetak/simpan PDF. Data laporan diambil dari API setelah login; rincian donatur/anggota tidak ditanam dalam HTML publik GitHub.
- Pemasukan baru memiliki jenis Proposal/donasi, Iuran anggota, atau Lainnya. Iuran harus dipilihkan anggota agar rekap cicilan dan sisa pembayaran terbarui. Metode pembayaran dicatat terpisah.
- Impor historis memakai endpoint admin `/api/import/laporan`, maksimal 25 transaksi per batch, mendukung dry-run, ID deterministik per baris sumber, serta penolakan konflik agar percobaan ulang tidak menggandakan saldo. Data sumber dan berkas impor tidak disimpan dalam repository.
- Impor mendukung pemasukan PO dan pinjaman serta pengeluaran aktual, dengan sumber dana, penerima, alamat, tautan bukti Google Drive privat, dan catatan koreksi nominal yang disetujui bendahara. Ringkasan memisahkan total uang masuk (termasuk pinjaman) dari dana terkumpul tanpa pinjaman. Nilai anggaran, sisa tagihan, dan rekap posisi kas tidak otomatis dijadikan transaksi.

Alamat utama GitHub Pages: https://tian090100.github.io/natal-nature2026/

Halaman GitHub Pages memakai API pada hosting server yang sudah ada untuk mempertahankan data kas dan bukti transfer. API tersebut harus berstatus publik; endpoint admin tetap memerlukan sesi bendahara. Tidak perlu akun ChatGPT untuk pengunjung maupun bendahara. Hosting server tidak dipindahkan ke GitHub karena GitHub Pages hanya melayani berkas statis.

Jalankan `npm run build:pages` untuk memperbarui folder `docs/`, commit hasilnya, dan push ke `main`. Sumber GitHub Pages adalah branch `main`, folder `/docs`. Halaman login ada di `/natal-nature2026/login/`. Token sesi disimpan sementara pada sessionStorage tab browser, dikirim melalui header Authorization, dan dihapus saat logout. Tutup tab untuk menghapus penyimpanan sesi lokal. Token kedaluwarsa setelah delapan jam.

Konfigurasi server `PUBLIC_APP_ORIGIN=https://tian090100.github.io` membatasi CORS ke origin GitHub Pages tersebut. Bila berpindah akun/domain GitHub, ubah konfigurasi ini dan alamat API pada `scripts/build-pages.mjs`.

- `/login`: form username dan password bendahara.
- `/admin`: pencatatan transaksi dan arsip bukti; wajib login.
- `/publik` atau `/`: saldo, pengeluaran, dan catatan transaksi sampai hari ini; tanpa login.
- Bukti transfer dan nama donatur tidak dikirim dalam laporan publik. Catatan dan keperluan pengeluaran bersifat publik.

PIC / penanggung jawab transfer wajib diisi pada pemasukan dan pengeluaran. PIC dicatat terpisah dari nama pengirim dan divisi/panitia, ditampilkan pada riwayat pengelola, dapat dicari, dan disertakan dalam laporan CSV. PIC tidak ditampilkan pada laporan publik. Transaksi lama tanpa PIC tetap dapat dibaca dan tampil dengan tanda kosong.

## Menjalankan di Cloudflare Workers

Memerlukan Node.js 22+, akun Cloudflare, dan R2. GitHub menyimpan kode; GitHub Pages tidak menjalankan autentikasi server atau penyimpanan bukti.

1. Jalankan `npx wrangler login`.
2. Buat bucket: `npx wrangler r2 bucket create natal-nature2026-bukti`. Jika nama berbeda, sesuaikan `wrangler.jsonc`.
3. Atur username: `npx wrangler secret put ADMIN_USERNAME`.
4. Buat hash password: `node scripts/password-hash.mjs`, lalu salin hasil hash ke `npx wrangler secret put ADMIN_PASSWORD_HASH`.
5. Jalankan `npm test`, kemudian `npx wrangler deploy`.

Untuk pengembangan lokal, simpan dua secret di `.dev.vars` yang tidak dilacak Git, lalu jalankan `npx wrangler dev`. Gunakan HTTPS saat dipublikasikan; cookie sesi memakai Secure dan HttpOnly.

Repository tidak menyertakan password, hash password produksi, sesi, data transaksi, atau bukti transfer. Data pada hosting sebelumnya tidak otomatis ikut pindah ke bucket Cloudflare baru. Cadangkan dan migrasikan data privat secara terpisah bila memindahkan hosting.

## Autentikasi dan data

Password diverifikasi di server memakai PBKDF2-SHA256 dengan salt acak dan 100.000 iterasi. Sesi berupa token acak 256 bit, disimpan sebagai hash di R2, berlaku delapan jam, dan dihapus saat logout. Mengganti hash password membatalkan sesi lama. Percobaan login dibatasi per alamat IP selama 15 menit. Batas berbasis R2 bersifat best effort untuk permintaan serentak; gunakan rate limiting Cloudflare untuk penguatan saat trafik meningkat.

OCR memakai Tesseract.js di browser. Nama dan nominal perlu diperiksa sebelum disimpan. PDF dapat diarsipkan dengan input manual. Bukti maksimal 10 MB. OCR awal memerlukan unduhan library/model dari CDN.

Parser mengenali label pengirim, `Sumber dana` pada bukti wondr BNI, serta pola bank dan nama seperti `KROM BANK - NAMA PENGIRIM`, nominal rupiah, dan tanggal Indonesia. Label penerima dipisahkan dari sumber dana. Jika nama belum terbaca, aplikasi mencoba lagi dengan foto diperbesar dan kontras ditingkatkan. Nama pengirim wajib diisi sebelum pemasukan disimpan; validasi berlaku di browser dan server. Nama atau nominal yang belum terbaca tetap harus diperiksa dan diisi sesuai bukti, tanpa menebak. Tombol `Lengkapi nama` tetap tersedia untuk catatan lama yang belum lengkap. Pengeluaran wajib memiliki keperluan.

`npm test` memeriksa login, penolakan akses tanpa sesi, cookie palsu, logout, pembatasan percobaan login, penyimpanan transaksi, arsip bukti, duplikasi bukti, saldo, dan pembatasan data publik. Pengujian memakai penyimpanan simulasi tanpa menyentuh data produksi.
