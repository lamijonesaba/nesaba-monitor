# WakaMonitor — SMK NESABA (demo client-side)

Tiruan **client-side** dari aplikasi monitoring KBM *WakaMonitor*: satu halaman statis yang berjalan sepenuhnya di browser — tanpa server, tanpa database, tanpa biaya. Di-host gratis di **GitHub Pages**.

**Live:** https://lamijonesaba.github.io/nesaba-monitor/

> Aplikasi asli yang menjadi acuan memakai FastAPI + SQLite di server. Versi ini menulis ulang alurnya ke HTML/CSS/JS murni: data contoh disimpan di `localStorage`, ekspor Excel/PDF dibuat di browser.

---

## Coba

| Peran | Email | Kata sandi |
|---|---|---|
| Admin | `admin@demo.sch.id` | `123` (atau `demo1234`) |
| Waka | `waka@demo.sch.id` | `demo1234` |
| Guru | `guru1@demo.sch.id` | `demo1234` |
| Siswa | `siswa1@demo.sch.id` | `demo1234` |

Halaman login juga punya tombol akun demo yang mengisi kredensial otomatis.

## Fitur

- **Login demo 4 peran** (admin, waka, guru, siswa) dengan navigasi berbeda per peran, sesi disimpan di `localStorage`.
- **Dashboard**: KPI, chart volume laporan mingguan (Chart.js), aktivitas terbaru; varian untuk waka (tren 14 hari), guru, dan siswa.
- **Konsol Laporan**: filter periode (semua/hari ini/minggu/bulan/custom), filter kelas & guru, 3 chart (distribusi kehadiran, S/I/A, tren harian), tabel berpaginasi, hapus laporan.
- **Ekspor di browser**: XLSX 3 sheet (Ringkasan, Laporan, Rekap Kelas) via SheetJS; PDF A4 landscape ber-KOP sekolah + tanda tangan via jsPDF + AutoTable.
- **Jurnal Kelas**: rekap Sakit/Izin/Alpha per kelas, tabel jurnal + pelapor, ekspor XLSX/PDF.
- **Master data**: CRUD pengguna, kelas, mapel, dan **grid jadwal 10 jam × 6 hari** per guru (klik sel untuk mengisi/menghapus).
- **Pengaturan**: profil sekolah, KOP & tanda tangan dengan pratinjau A4, backup/restore JSON, reset data.
- **Siswa**: form "Lapor Aktivitas" yang menambah laporan baru ke data demo.
- **UI**: mobile-first (bottom nav) → sidebar 288px di desktop, mode gelap, banner demo, format tanggal/jam `id-ID`.

## Teknologi

Tanpa build step, tanpa dependensi npm saat runtime:

| Bagian | Isi |
|---|---|
| Markup | `index.html` (single page, hash router) |
| Gaya | `assets/css/app.css` — design token + komponen, dark mode |
| Logika | `assets/js/store.js` (seed + localStorage), `ui.js`, `views.js`, `app.js` |
| Ekspor | `assets/js/export.js` |
| Vendor | Chart.js 4.4.7, SheetJS 0.18.5, jsPDF 2.5.2 + AutoTable 3.8.4 (disalin lokal, bukan CDN) |

## Menjalankan lokal

```bash
python3 -m http.server 8099
# buka http://127.0.0.1:8099
```

Bisa juga dibuka langsung dari `file://` (semua aset relatif), tetapi server lokal lebih aman untuk uji unduhan.

## Deploy ke GitHub Pages

Repositori ini siap dipakai apa adanya:

1. Buat repo publik, dorong seluruh isi direktori ke branch `main`.
2. Di GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → `main` / `/ (root)`**.
3. Tunggu 1–2 menit, situs aktif di `https://<user>.github.io/<repo>/`.

Contoh dengan GitHub CLI:

```bash
gh repo create nesaba-monitor --public --source . --push
gh api "repos/{owner}/nesaba-monitor/pages" -X POST -f 'source[branch]=main' -f 'source[path]=/'
```

## Struktur data (localStorage `nesaba.db.v1`)

```
users     { id, name, email, role, classId, code, nip, password }
classes   { id, name, level, total }
subjects  { id, name, teacherId }
schedule  { id, teacherId, day, period, classId, subjectId, room }
reports   { id, date, classId, subjectId, teacherId, period, attendance,
            arrival, agenda, journal, s, i, a, reporterId, createdAt }
settings  { schoolName, address, city, email, website, kop1, kop2,
            wakaName, wakaNip, headName, headNip }
```

Data awal dibangkitkan deterministik (±340 laporan pada 3 minggu terakhir, 18 pengguna, 6 kelas, 10 mapel, 140 slot jadwal). Menu **Pengaturan → Muat Ulang Data Contoh** mengembalikannya.

## Batasan (sengaja)

- **Bukan autentikasi sungguhan.** Semua logika ada di klien; kata sandi tersimpan sebagai teks di `localStorage`. Jangan pakai untuk data nyata.
- **Data per-perangkat.** Tidak ada sinkronisasi antar pengguna/perangkat; ajak kolaborator cukup dengan backup JSON.
- **Tanpa backend.** Ekspor dibuat di browser; tidak ada unggah berkas ke server.

## Lisensi

MIT — lihat `LICENSE`. Kode UI ditulis ulang dari pengamatan aplikasi demo, bukan salinan kode aslinya.
