# Studio Kolase — Web Photobooth & Frame Editor

Web photobooth interaktif dengan editor frame bergaya galeri seni kontemporer & zine, berjalan **100% di browser (client-side)**. Tidak ada backend, database, login, atau pengiriman foto ke server mana pun.

## Privasi & Keamanan

- **Fotomu tidak pernah dikirim ke server** — seluruh akses kamera, pengolahan gambar, komposisi canvas, dan ekspor PNG/JPG terjadi lokal di perangkat pengguna.
- Semua data sesi otomatis hilang saat tab/halaman ditutup, kecuali pengguna mengunduh hasil atau mengekspor desain frame sebagai file JSON.
- Stream kamera otomatis dimatikan (`track.stop()`) saat sesi foto selesai atau pengguna meninggalkan halaman.

## Fitur Utama

- **5 Pilihan Layout:** Strip 2 Foto, Strip 3 Foto, Strip 4 Foto, Grid 2×2, dan Polaroid dengan pratinjau bentuk.
- **Kamera & Mode Galeri:** Pratinjau langsung (`getUserMedia`), ganti kamera depan/belakang, toggle mode cermin, hitung mundur (3/5/10 detik), efek kilat putih + suara rana, ulang foto per slot, serta unggah foto lokal dari galeri.
- **8 Template Frame Bawaan:** *Kolase Majalah*, *Film Analog*, *Galeri*, *Holografik*, *Risograph Duotone*, *Bauhaus*, *Botanikal*, dan *Stiker Bomb*.
- **Editor Frame Interaktif (Konva.js):**
  - Geser dan zoom foto di dalam slot.
  - Tambah stiker ilustrasi SVG bawaan, emoji, teks (6 pilihan font), dan bentuk dasar.
  - Pindah, ubah ukuran, putar, duplikat, hapus, dan atur urutan layer.
  - Ubah warna latar, warna/ketebalan border, dan sudut membulat.
  - Upload overlay frame PNG/JPG/WEBP (maksimal 5 MB).
  - Snap otomatis ke tepi dan tengah canvas dengan garis bantu.
  - Riwayat **Undo / Redo** hingga 30 langkah (Zustand).
- **Ekspor & Impor:**
  - Ekspor gambar resolusi tinggi (sisi terpendek minimal 1500 px) dalam format PNG atau JPG.
  - Ekspor/impor desain frame (tanpa foto) ke/dari file JSON dengan validasi skema.
- **Tema Studio Kolase:** Mode terang & gelap dengan palet kontras tinggi (`#14111F`, `#F6F0E4`, `#6C4DFF`, `#FF7A2F`, `#C6F432`, `#2BD9C8`).

## Stack Teknologi

- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** Tailwind CSS v4
- **Canvas Editor:** `react-konva` (Konva.js)
- **State & Undo/Redo:** Zustand
- **Animasi:** Framer Motion
- **Ikon:** Lucide React

## Cara Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

> **Catatan Kamera:** Browser mewajibkan `https://` atau `http://localhost` agar `navigator.mediaDevices.getUserMedia` dapat mengakses kamera.
