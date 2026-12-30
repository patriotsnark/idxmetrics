# IDXMetrics

Bandingkan semua emiten di Bursa Efek Indonesia terhadap pasar, sektor, dan industrinya. Situs statis, tanpa server.

| File | Isi |
|---|---|
| `index.html`, `app.js` | Halaman dan logika situs |
| `report.js`, `lib/` | Laporan PDF dan Excel, dibuat di browser pembaca |
| `data/core.js`, `data/A.js` sampai `K.js` | Angka laporan keuangan, satu file rincian per sektor IDX-IC |
| `data/fair.js` | Bahan perhitungan nilai wajar per emiten; baris atas berisi yield SUN 10 tahun, premi risiko, dan pertumbuhan jangka panjang |
| `prices.json`, `history.json` | Harga terakhir, volume, dan harga akhir bulan, ditulis otomatis |
| `logos/` | Logo emiten, satu gambar gabungan per sektor |
| `scripts/` | Pembaru harga dan penyusun situs |
| `.github/workflows/site.yml` | Jadwal cadangan, pemicu utamanya cron-job.org |

Harga diambil dari Yahoo Finance setiap Senin sampai Jumat pukul 09.10 dan 16.10 WIB, diulang pukul 09.25 dan 16.25. Pemicunya cron-job.org, karena jadwal bawaan GitHub sering terlambat berjam-jam. Skrip melihat kapan IHSG terakhir diperdagangkan, jadi akhir pekan dan hari libur bursa otomatis dilewati. Untuk memperbarui kapan saja: tab **Actions**, pilih **Site and prices**, klik **Run workflow**.

Laporan keuangan di `data/` berasal dari tabel Data dan Rasio Keuangan BEI (November 2026) dan Yahoo Finance. Bagian ini tidak otomatis dan perlu diperbarui setiap ada laporan kuartal baru.

Logo adalah merek milik masing-masing perusahaan. Font Plus Jakarta Sans memakai lisensi OFL, jsPDF memakai lisensi MIT.
