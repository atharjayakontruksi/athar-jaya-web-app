# Athar Jaya Web App v11 — Profil Usaha & Pengaturan

Versi ini menambahkan **Pengaturan → Profil Usaha** sehingga data identitas bisnis tidak lagi hardcode.

## Data yang bisa diubah dari aplikasi
- Logo usaha (PNG/JPG/WEBP)
- Nama usaha
- Alamat
- NPWP
- No. HP/WhatsApp
- Email
- Bank
- Nomor rekening
- Atas nama rekening
- Default pajak (PPN 11% / Non-PPN)
- Tampilkan/sembunyikan logo pada PO/Invoice
- Footer/catatan dokumen

Data profil disimpan bersama state aplikasi dan ikut dikirim saat membuat PDF WhatsApp. PO/Invoice yang dicetak membaca profil tersebut secara dinamis.

## Menjalankan
```bash
npm install
npm start
```
Lalu buka `http://localhost:3000`.

## Catatan
Aplikasi tetap menyimpan cache di browser dan melakukan sinkronisasi ke endpoint `/api/state` bila server tersedia. Untuk penggunaan banyak admin secara online, autentikasi dan database terpisah per akun bisnis masih perlu ditambahkan sebelum production deployment.

WhatsApp Cloud API menggunakan `.env`: `META_ACCESS_TOKEN`, `META_PHONE_NUMBER_ID`, dan konfigurasi terkait. Jangan masukkan token rahasia ke browser atau kirim token ke orang lain.


## v12 — Online Admin Login
- Ditambahkan login admin sebelum mengakses data.
- Session token dikirim ke API state sehingga data tidak lagi terbuka tanpa login.
- Username/password server diatur lewat `.env` (`ADMIN_USER`, `ADMIN_PASSWORD`).
- Data bisnis tetap tersimpan di server pada `DATA_DIR/state.json`; browser hanya menyimpan cache/session token.
- Sebelum dipasang ke internet, ganti `ADMIN_PASSWORD` dengan password kuat dan gunakan HTTPS.
