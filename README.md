# OtoBekas — Website Jual Beli Mobil Bekas

Tugas Akhir Pemrograman Web. Frontend berbasis Node.js (Vite) dengan HTML, CSS, dan JavaScript.

## Fitur
- Daftar mobil bekas (grid kartu)
- Pencarian (nama, merek, kota) + pengurutan harga/tahun
- Halaman detail: galeri foto, spesifikasi, deskripsi, ulasan, tombol hubungi penjual

## Web API
[DummyJSON Products API](https://dummyjson.com/docs/products), kategori `vehicle`.
Harga dikonversi dari USD ke Rupiah (estimasi kurs). Tahun, kilometer, transmisi, bahan bakar,
dan kota dibuat otomatis (data simulasi) karena tidak tersedia di API.

## Menjalankan
```bash
npm install
npm run dev     # buka http://localhost:5173
npm run build   # hasil di folder dist
```
