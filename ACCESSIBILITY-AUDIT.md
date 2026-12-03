# Accessibility audit — Minimarket POS & RBAC

## Cakupan dan batasan

Audit ini mencatat perubahan implementasi dan pemeriksaan statis pada prototipe HTML/CSS/JavaScript. Pemeriksaan otomatis dengan Lighthouse, axe DevTools, WAVE, W3C HTML Validator, dan pengujian manual dengan pembaca layar **belum dijalankan**. Karena itu, dokumen ini bukan sertifikasi atau klaim bahwa WCAG 2.1 Level AA telah terpenuhi.

## Perubahan yang diterapkan

- Landmark HTML, satu judul utama per halaman, urutan heading yang lebih jelas, label form eksplisit, nama aksesibel untuk tombol, dan tabel dengan caption serta header kolom.
- Skip link, navigasi berupa tautan HTML, status halaman aktif (`aria-current`), fokus keyboard yang terlihat, tab login dengan state yang diumumkan, dan kontrol PIN berlabel per digit.
- Dialog otorisasi memakai `role="dialog"`, `aria-modal`, label/deskripsi, konten latar `inert`, pembatasan fokus, pemulihan fokus pemicu, dan penutupan dengan Escape.
- Error login dan otorisasi serta notifikasi memakai live region. Field nominal diskon/alasan memiliki validasi dan pesan yang diumumkan browser.
- Palet teks, tombol aksi, dan status badge digelapkan agar kontras lebih baik; informasi status tidak hanya ditandai dengan warna.
- Layout menyesuaikan layar kecil; tabel lebar berada dalam area yang dapat digulir horizontal dan diakses dengan keyboard. Konten memakai ukuran relatif agar dapat diperbesar.
- Konten hasil render meng-escape teks dinamis, termasuk alasan void, sebelum dimasukkan ke tabel.

## Pemetaan kriteria WCAG 2.1

| Kriteria | Status implementasi | Verifikasi yang masih diperlukan |
| --- | --- | --- |
| 1.1.1 Non-text Content | Tidak ada gambar informatif pada prototipe; kontrol memiliki label teks. | Pastikan alternatif teks ditambahkan bila aset gambar dimasukkan kemudian. |
| 1.3.1 Info and Relationships | Landmark, heading, label, caption tabel, serta header kolom semantik tersedia. | Periksa urutan dan asosiasi pada screen reader. |
| 1.4.3 Contrast (Minimum) | Kombinasi yang dihitung: teks muted `#475569`/putih 7.58:1; teks tombol putih pada danger 6.47:1, warning 6.85:1, success 7.13:1; teks badge berada pada rentang 7.79–9.52:1. | Ukur seluruh kombinasi final memakai axe/WAVE dan verifikasi state hover/disabled. |
| 1.4.4 Resize Text | Tidak ada pembatasan zoom; ukuran teks mayoritas relatif. | Uji zoom browser 200% pada seluruh halaman dan pastikan tidak ada konten hilang. |
| 1.4.10 Reflow | Layout beralih ke satu kolom; tabel dapat digulir horizontal sebagai data dua dimensi. Smoke test viewport 375 px pada POS, dashboard, dan pengguna tidak menemukan overflow halaman; tabel dashboard tetap dapat digulir. | Uji target 320/390/768/1024/1280/1440/1920 px serta zoom 200–400%. |
| 1.4.11 Non-text Contrast | Border kontrol, indikator fokus, dan state interaktif diperkuat. | Verifikasi kontras visual komponen/indikator terhadap latar aktual dengan alat audit. |
| 2.1.1 Keyboard | Tautan, tombol, form, tab login, dan aksi tabel memakai elemen native. Tombol panah/Home/End mengoperasikan tab login. | Uji semua alur utama hanya dengan keyboard. |
| 2.1.2 No Keyboard Trap | Dialog otorisasi dapat ditutup dengan Escape; smoke test memverifikasi pembatasan fokus, konten latar inert, siklus Shift+Tab, dan fokus kembali ke pemicu. | Uji semua jalur penutupan secara manual dengan beragam browser/pembaca layar. |
| 2.4.3 Focus Order | Skip link ditempatkan pertama; urutan DOM mengikuti urutan visual utama. | Tinjau tab order setiap halaman, termasuk tabel dan dialog. |
| 2.4.6 Headings and Labels | Judul halaman, section, dan label form menjelaskan tujuan. | Tinjau pemahaman label dengan pengguna/pembaca layar. |
| 2.4.7 Focus Visible | `:focus-visible` menampilkan outline yang jelas. | Uji kontras dan visibilitas fokus pada seluruh kombinasi kontrol. |
| 3.3.1 Error Identification | Kesalahan login dan PIN manager ditampilkan pada live region; validasi input memberi feedback. Smoke test mencoba otorisasi diskon valid. | Uji pengumuman error pada browser dan screen reader yang didukung. |
| 3.3.2 Labels or Instructions | Field memiliki label; PIN dan input barcode memiliki instruksi/nama yang dapat diakses. | Pastikan instruksi tetap jelas pada semua ukuran layar. |
| 4.1.2 Name, Role, Value | Kontrol native, state tab, navigasi aktif, dan dialog memakai nama/role/state yang tersedia. Snapshot browser menunjukkan landmark, heading, label, caption, dan nama kontrol. | Uji pohon aksesibilitas dengan axe dan screen reader. |

## Hasil pemeriksaan saat refactor

- Sintaks JavaScript (`node --check`) dan whitespace Git (`git diff --check`) lolos.
- Pemeriksaan lokal memastikan semua referensi CSS/JS relatif tersedia dan tidak ada ID duplikat; tidak ada atribut event inline pada halaman hasil refactor.
- Smoke test browser pada server lokal mencakup quick-switch/login kedua peran, navigasi semua halaman, transaksi tunai dan perubahan stok lintas halaman, otorisasi diskon, penutupan dialog dengan Escape, serta reflow halaman di lebar 375 px.
- Lighthouse, axe DevTools, WAVE, W3C HTML Validator, dan uji screen reader belum dijalankan.

## Tindak lanjut sebelum menyatakan kepatuhan

1. Jalankan Lighthouse Accessibility, axe DevTools, WAVE, serta W3C HTML Validator pada semua halaman, lalu perbaiki temuan.
2. Selesaikan skenario keyboard: login kedua metode, alur POS dan otorisasi, approval, pengubahan harga, reset PIN, dan navigasi role.
3. Uji screen reader setidaknya dengan VoiceOver/Safari atau NVDA/Firefox, termasuk live region, dialog, tabel, dan pergantian halaman.
4. Uji reflow, zoom 200%, dan viewport yang tercantum di atas; catat hasil aktual serta screenshot/temuan.
