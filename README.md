# Minimarket POS & RBAC

Prototipe interaktif minimarket dengan login berbasis peran, transaksi kasir, stok, persetujuan manager, jejak audit, dan manajemen pengguna. Setiap tampilan aplikasi tersedia sebagai halaman HTML tersendiri, dengan CSS dan JavaScript bersama di folder `assets/`.

## Menjalankan secara lokal

Tidak ada dependency atau proses build yang diperlukan.

- **VS Code Live Server:** buka `index.html`, lalu pilih **Open with Live Server**.
- **Server Python:** jalankan `python3 -m http.server 8000` dari root project, lalu buka `http://localhost:8000`.

Buka `index.html` sebagai halaman masuk. Navigasi aplikasi hanya tersedia setelah login dan diarahkan menurut peran pengguna.

## Kredensial demo

- Kasir Budi: PIN `123456`
- Kasir Siti: PIN `654321`
- Manager/Owner: `manager@minimarket.id` / `admin123`
- PIN otorisasi manager untuk aksi sensitif: `999999`

Tombol Quick-Switch pada halaman login juga dapat digunakan untuk menguji tampilan tiap peran.

## Peta halaman

| Halaman | Peran | Fungsi |
| --- | --- | --- |
| `index.html` | Umum | Login kasir/manager dan akses demo |
| `pages/kasir-pos.html` | Kasir | Keranjang, pembayaran, diskon, dan pengajuan void |
| `pages/kasir-stok.html` | Kasir | Melihat stok tanpa HPP dan margin |
| `pages/dashboard.html` | Manager | KPI, antrean persetujuan, stok, dan perubahan harga |
| `pages/audit.html` | Manager | Riwayat aktivitas sensitif |
| `pages/pengguna.html` | Manager | Daftar pengguna dan reset PIN kasir |

`assets/css/` memisahkan token/global, layout, komponen, dan aturan aksesibilitas. `assets/js/` memisahkan komponen UI, navigasi/RBAC halaman, dan alur aplikasi.

## Catatan prototipe

State demo lintas halaman disimpan pada `localStorage` browser. Autentikasi dan RBAC di sisi klien hanya untuk demonstrasi, bukan mekanisme keamanan produksi. Jangan gunakan kredensial, data pelanggan, atau data transaksi nyata. Integrasi produksi memerlukan autentikasi dan otorisasi server-side.

Hasil dan batas pengujian aksesibilitas dicatat di [ACCESSIBILITY-AUDIT.md](./ACCESSIBILITY-AUDIT.md).
