# Athar Jaya Web App — Online Deployment

## Login awal
Username: `admin`
Password: `AdminAJK2026!`

**Segera ganti password** dari menu **Keamanan Admin** setelah login.

## Deploy ke Render
1. Buat repository GitHub baru dan upload isi folder `app` ini.
2. Di Render pilih **New > Blueprint** dan pilih repository tersebut. Render akan membaca `render.yaml`.
3. Isi environment variable `ADMIN_PASSWORD` dengan password kuat pilihan Anda.
4. Isi `PUBLIC_BASE_URL` dengan URL Render setelah service dibuat, misalnya `https://nama-app.onrender.com`.
5. Jika memakai WhatsApp Cloud API, isi `META_ACCESS_TOKEN` dan `META_PHONE_NUMBER_ID` di Environment.
6. Setelah deploy selesai, buka URL HTTPS Render.

Data aplikasi disimpan di persistent disk `/var/data`. Jangan menghapus disk jika ingin mempertahankan data.

## Catatan keamanan
- Jangan memasukkan token Meta ke frontend/browser.
- Ganti password default setelah login pertama.
- Untuk produksi dengan banyak admin, tambahkan database PostgreSQL dan role management.
