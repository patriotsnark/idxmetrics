# IDXMetrics

Bandingkan semua emiten di Bursa Efek Indonesia terhadap pasar, sektor, dan industrinya. Situs statis, tanpa server.

| File | Isi |
|---|---|
| `index.html`, `app.js` | Halaman dan logika situs |
| `report.js`, `lib/` | Laporan PDF dan Excel, dibuat di browser pembaca |
| `data/core.js`, `data/A.js` sampai `K.js` | Angka laporan keuangan, satu file rincian per sektor IDX-IC |
| `prices.json`, `history.json` | Harga terakhir dan harga akhir bulan, ditulis otomatis |
| `logos/` | Logo emiten, satu gambar gabungan per sektor |
| `scripts/` | Pembaru harga dan penyusun situs |
| `.github/workflows/site.yml` | Jadwal: sesi pembukaan dan penutupan setiap hari bursa |

Harga diambil dari Yahoo Finance. Skrip melihat kapan IHSG terakhir diperdagangkan, jadi akhir pekan dan hari libur bursa otomatis dilewati. Untuk memperbarui kapan saja: tab **Actions**, pilih **Site and prices**, klik **Run workflow**.

Laporan keuangan di `data/` berasal dari tabel Data dan Rasio Keuangan BEI (November 2026) dan Yahoo Finance. Bagian ini tidak otomatis dan perlu diperbarui setiap ada laporan kuartal baru.

Logo adalah merek milik masing-masing perusahaan. Font Plus Jakarta Sans memakai lisensi OFL, jsPDF memakai lisensi MIT.
