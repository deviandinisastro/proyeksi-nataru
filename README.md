<div align="center">

# Dashboard Proyeksi Angkutan Nataru 2026/2027
### National Multimodal Mobility Forecasting & Decision Support System (DSS)

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-003882?style=for-the-badge&logo=github)](https://deviandinisastro.github.io/proyeksi-nataru/)
[![Institution](https://img.shields.io/badge/Pusdatin-Kemenhub%20RI-1A56A8?style=for-the-badge)](https://kemenhub.go.id/)
[![Model](https://img.shields.io/badge/Forecasting-Damped%20Holt--Winters-388AEB?style=for-the-badge)](#5-metodologi-peramalan--validasi-7-model)
[![GIS](https://img.shields.io/badge/Web%20GIS-1.212%20Simpul%20%C2%B7%2038%20Provinsi-52B2AD?style=for-the-badge)](#2-pratinjau-antarmuka-dashboard)

**Purwarupa Sistem Penunjang Keputusan (DSS) berbasis Web Interaktif & Business Intelligence** untuk pemantauan dan proyeksi mobilitas penumpang, armada angkutan umum, serta beban koridor lalu lintas selama **18 Hari Operasional Posko Terpadu Natal 2026 & Tahun Baru 2027 (`18 Des 2026 – 4 Jan 2027`)**.

*Dikembangkan secara mandiri dalam program Magang Mandiri pada **Tim Pengelolaan Data, Pusat Data dan Teknologi Informasi (Pusdatin), Kementerian Perhubungan Republik Indonesia**.*

[**Buka Live Dashboard →**](https://deviandinisastro.github.io/proyeksi-nataru/)

</div>

---

## 1. Ringkasan Proyek & Masalah Bisnis

Selama periode **Posko Terpadu Angkutan Natal dan Tahun Baru (Nataru)**, pergerakan masyarakat nasional melonjak tajam dalam pola **dua gelombang (*twin peaks*)** yang sangat berbeda dari hari biasa. Pimpinan operasional membutuhkan jawaban cepat atas empat pertanyaan kritis:
1. **Berapa** estimasi beban total penumpang, armada angkutan umum, dan kendaraan jalan tol/arteri dibanding tahun lalu?
2. **Kapan** hari puncak arus mudik Natal dan arus balik Tahun Baru terjadi agar status siaga posko dapat ditetapkan sejak dini?
3. **Di mana** simpul transportasi (bandara, stasiun, terminal, pelabuhan) yang paling padat di seluruh 38 provinsi?
4. **Koridor kritis mana** (gerbang tol & lintas penyeberangan ASDP) yang membutuhkan rekayasa lalu lintas (*buffer zone* / pengalihan truk logistik)?

### Ringkasan Kontribusi End-to-End (Data Analytics & Systems Engineering)
- **ETL & Standarisasi Data Historis (Python):** Mengaudit dan menyeragamkan arsip CSV 4 musim Posko (2022–2025) dari portal Strategi Kemenhub menjadi rentang baku **18 hari operasional (`H-7` s.d. `H+10`)**, menghasilkan dataset bersih 100% sinkron dengan Laporan Rekonsiliasi resmi (**360 baris penumpang** & **504 baris sarana**).
- **Pemisahan Metrik & Pencegahan *Double Counting*:** Menerapkan standar data **Keberangkatan (`Penumpang_Berangkat`)** untuk mencegah penghitungan ganda antar-simpul, serta memisahkan tegas satuan **Armada Angkutan Umum (`421.470 armada`)** dari **Kendaraan Jaringan Jalan Tol & Arteri (`57.876.196 kendaraan`)**.
- **Turnamen 7 Model *Time-Series* (*Backtesting* MAPE/RMSE):** Menguji 7 metode peramalan pada data *holdout* 2025 sebelum menetapkan **Damped Holt-Winters ($\varphi = 0{,}85$)** sebagai model terpadu yang paling stabil lintas 5 moda, 18 hari, dan 1.212 simpul.
- **Audit Forensik Geospasial 2 Tahap (Web GIS):** Memeriksa kualitas koordinat pada seluruh **1.212 simpul di 38 provinsi** dan mengoreksi **222 koordinat salah lokasi / *fallback centroid*** hingga lulus uji nol-toleransi antar-provinsi.
- **Penyajian Ganda (Web DSS + BI Metabase):** Menyajikan antarmuka web SPA 6 modul ringan (`< 1 detik` muat, Mode Terang/Gelap, ekspor CSV) beserta rancangan **Single-Table Master Datamart (`4.217 baris × 38 kolom`, 16 modul)** yang siap pakai untuk platform BI Metabase internal.

---

## 2. Pratinjau Antarmuka Dashboard

<table>
  <tr>
    <td width="50%">
      <strong>Modul 1 — Ikhtisar Proyeksi Posko & Kalender Siaga 18 Hari</strong><br/>
      <img src="docs/screenshots/01_executive_overview.png" alt="Ikhtisar Proyeksi Posko Nataru 2026/2027" width="100%"/>
    </td>
    <td width="50%">
      <strong>Modul 2 — Tren Harian 18 Hari (2024 vs 2025 vs Proyeksi 2026)</strong><br/>
      <img src="docs/screenshots/02_daily_trend.png" alt="Tren Harian Proyeksi Multimoda" width="100%"/>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Modul 4 — Peta Spasial Web GIS (1.212 Simpul · 38 Provinsi)</strong><br/>
      <img src="docs/screenshots/03_spatial_gis_map.png" alt="Peta Spasial GIS 1.212 Simpul Nasional" width="100%"/>
    </td>
    <td width="50%">
      <strong>Modul 5 — Titik Kritis 4 Gerbang Tol Utama & 3 Lintas ASDP</strong><br/>
      <img src="docs/screenshots/04_corridor_tol_asdp.png" alt="Pemantauan Titik Kritis Tol & ASDP" width="100%"/>
    </td>
  </tr>
</table>

---

## 3. Hasil Proyeksi & Temuan Analitik Utama (Nataru 2026/2027)

Berdasarkan model **Damped Holt-Winters ($\varphi = 0{,}85$)** selama **18 hari operasional posko (18 Des 2026 – 4 Jan 2027)**:

| Indikator Utama | Nilai Proyeksi 2026/2027 | Keterangan Operasional |
| :--- | :---: | :--- |
| **Total Proyeksi Penumpang (5 Moda)** | **18.462.913 orang** | Tumbuh **+3,44% YoY** vs Realisasi 2025 (`17.848.066 orang`) |
| **Rata-Rata Beban Harian** | **1.025.717 orang/hari** | Tolok ukur *baseline* untuk menghitung rasio lonjakan (*Surge Index*) |
| **Puncak Mudik Natal (Peak 1)** | **1.149.332 orang** | **H-1 (Kamis, 24 Des 2026)** · `1,12×` rata-rata harian *(didahului H-2: 1.129.534)* |
| **Puncak Arus Balik (Peak 2)** | **1.127.235 orang** | **H+9 (Minggu, 3 Jan 2027)** · `1,10×` rata-rata harian |
| **Total Armada Angkutan Umum (5 Moda)** | **421.470 armada** | Pesawat, kereta api, bus, kapal laut, & kapal ASDP |
| **Total Kendaraan Jaringan Jalan** | **57.876.196 kendaraan** | Jalan Tol (`24.759.291`, `+16,76%`) + Jalan Arteri (`33.116.905`, `+14,26%`) |

### Rekapitulasi 5 Moda Angkutan Umum

| Moda Transportasi | Realisasi 2025 | Proyeksi 2026/2027 | Pertumbuhan YoY | Pangsa Moda | Estimasi Sarana Operasi | Simpul Pantau |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Angkutan Udara** | 4.770.215 | **4.880.174** | +2,31% | **26,43%** | 44.332 armada (+6,06%) | 257 Bandara |
| **Kereta Api** | 3.869.519 | **4.062.995** | +5,00% | 22,01% | 70.814 armada (+7,83%) | 197 Stasiun |
| **Penyeberangan (ASDP)** | 3.792.149 | **3.816.033** | +0,63% | 20,67% | 25.945 armada (-0,72%) | 276 Pelabuhan |
| **Angkutan Jalan (Bus)** | 3.161.450 | **3.434.854** | **+8,65%** | 18,60% | 247.027 armada (+10,65%) | 215 Terminal |
| **Angkutan Laut** | 2.254.733 | **2.268.857** | +0,63% | 12,29% | 33.352 armada (**+13,55%**) | 267 Pelabuhan |
| **Total 5 Moda** | **17.848.066** | **18.462.913** | **+3,44%** | **100,00%** | **421.470 armada** | **1.212 Simpul** |

### Insight Operasional Penting
- **Dominasi vs Laju Pertumbuhan:** **Angkutan Udara** menyumbang pangsa penumpang terbesar (`26,43%`, dengan Bandara Soekarno-Hatta sendiri mencapai `1.507.363` orang atau `30,9%` pangsa udara), sementara **Angkutan Jalan** mencatat pertumbuhan penumpang tertinggi (`+8,65% YoY`) dan **Angkutan Laut** mencatat kenaikan operasional armada tertinggi (`+13,55% YoY`).
- **Konsentrasi Spasial:** Sekitar **59,7%** volume penumpang terkonsentrasi di koridor Pulau Jawa dan Lintas Penyeberangan Selat Sunda.
- **Titik Kritis Gerbang Tol Jabodetabek:** Estimasi arus **Keluar Jakarta** mencapai **`3.474.796 kendaraan` (`+16,20%`)** dan **Masuk Jakarta** mencapai **`3.580.021 kendaraan` (`+15,99%`)**, dengan beban tertinggi di **GT Cikupa (Merak/Banten)** (`1.234.563` masuk / `1.049.910` keluar) diikuti koridor wisata **GT Ciawi**, **GT Kalitama**, dan **GT Cikatama**.
- **Komposisi Kendaraan 3 Lintas ASDP:**
  - **Merak–Bakauheni (`612.235 kendaraan`):** 65% didominasi Mobil Pribadi R4 (`397.953`) — memerlukan aktivasi *buffer zone* KM 43 & KM 68A.
  - **Ketapang–Gilimanuk (`454.837 kendaraan`):** porsi Sepeda Motor R2 mencapai 35% (`159.193`) yang mencerminkan arus wisata Jawa–Bali.
  - **Ciwandan & BBJ Bojonegara (`156.165 kendaraan`):** 85% adalah Truk Logistik Sumbu 3+ (`132.740`) sebagai pelabuhan kontinjensi pengalihan angkutan barang.

---

## 4. Arsitektur 6 Modul Aplikasi Web

1. **Ikhtisar Proyeksi Posko (`#executive`)** — 4 KPI makro nasional, Donut Chart & Tabel 6 Kolom Pangsa Moda + Sarana Operasi, **Kalender Beban 18 Hari** dengan filter status interaktif (`Semua 18` / `Normal 6` / `Waspada 9` / `Siaga Puncak 3`), serta ringkasan titik kritis Tol & ASDP.
2. **Tren Harian Proyeksi (`#harian`)** — Komparasi 3 tahun (`2024`, `2025`, `2026`) dalam mode **Batang & Garis**, pengalih metrik **Penumpang vs Sarana/Kendaraan** (terpisah bersih antara *Angkutan Umum* dan *Jaringan Jalan*), 4 KPI dinamis, serta fitur **Unduh CSV (18 Hari)**.
3. **Direktori Simpul Multimoda (`#simpul`)** — Grafik batang horizontal **Top 10 Simpul Terpadat** (100% *Apple-to-Apple* dalam moda yang sama) dan tabel direktori lengkap 1.212 simpul dengan pencarian langsung di header tabel.
4. **Peta Spasial Proyeksi (`#map`)** — Web GIS interaktif berbasis Leaflet.js untuk **1.212 titik terverifikasi di 38 provinsi**, mendukung OpenStreetMap, Citra Satelit Esri, Mode Gelap, **Heatmap Kepadatan**, dan navigasi *fly-to* dua arah dari tabel direktori.
5. **Titik Kritis Tol & ASDP (`#koridor`)** — Pemantauan 4 Gerbang Tol Utama Jabodetabek, komposisi golongan kendaraan (R4/R2/Truk S3+) pada 3 Lintas ASDP, serta **Direktori Jaringan Lalu Lintas Nasional** (**43 Gerbang Tol** & **44 Ruas Jalan Arteri**).
6. **Matriks & Metodologi (`#metodologi`)** — Transparansi analitik 8 bagian: integritas dataset, formulasi matematis, rumus *Damped Holt-Winters*, tabel lengkap **Turnamen 7 Model MAPE**, matriks 12 indikator, serta glosarium istilah resmi Pusdatin.

---

## 5. Metodologi Peramalan & Validasi 7 Model

Sebelum menentukan proyeksi akhir, dilakukan uji balik (*backtesting*) pada data historis 2022–2024 terhadap realisasi 2025 menggunakan **7 metode deret waktu**:
1. *Seasonal Naive (2024)*
2. *Moving Average (2-Yr)*
3. *Proportional Daily Profile (PDP)*
4. *Holt-Winters Additive*
5. ***Damped Holt-Winters ($\varphi = 0{,}85$)* — Model Terpadu Terpilih**
6. *ARIMA (1,1,1)*
7. *SARIMAX (Peak Calendar Regressor)*

Model **Damped Holt-Winters** dipilih sebagai mesin proyeksi tunggal agar agregasi seluruh 6 modul (total nasional, 5 moda, 18 hari, dan 1.212 simpul) **konsisten 100% tanpa selisih pembulatan**, sekaligus menahan ekstrapolasi agresif (*over-forecasting*) melalui parameter redaman kapasitas fisik $\varphi = 0{,}85$:

$$\hat{y}_{t+h \mid t} = \left( \ell_t + \sum_{i=1}^{h} \varphi^i b_t \right) \times s_{t+h-m}$$

---

## 6. Teknologi & Struktur Repositori

- **Data Processing & Forecasting:** Python 3 (`pandas`, `numpy`, `statsmodels`)
- **Frontend & UI System:** HTML5, Tailwind CSS (Palet *INA Digital Foundation*, Light & Dark Mode), Vanilla ES6 JavaScript
- **Visualisasi & GIS:** Plotly.js, Leaflet.js v1.9.4 + Leaflet.heat, Lucide Icons, Plus Jakarta Sans
- **BI Integration & Deployment:** Single-Table Master Datamart CSV (Metabase-ready) & GitHub Pages

```text
proyeksi-nataru-dss/
├── index.html                    # Antarmuka SPA 6 modul terpadu
├── assets/
│   ├── css/                      # Styling tema & komponen UI
│   └── js/
│       ├── app.js                # Router navigasi, state, & Dark Mode
│       ├── executive.js          # Modul 1: KPI, Donut Chart, & Kalender 18 Hari
│       ├── harian.js             # Modul 2: Tren 18 Hari, Filter 2 Grup, & Ekspor CSV
│       ├── simpul.js             # Modul 3: Top 10 Simpul & Direktori Pencarian
│       ├── map_gis.js            # Modul 4: Web GIS Leaflet 1.212 titik & Heatmap
│       └── koridor.js            # Modul 5: 4 GT Utama, 3 ASDP, 43 GT & 44 Arteri
├── data/
│   ├── nataru_data.json          # Bundel data proyeksi & turnamen 7 model tervalidasi
│   └── spatial_nodes.json        # 1.212 koordinat simpul nasional teraudit (38 provinsi)
└── docs/
    └── screenshots/              # Tangkapan layar dokumentasi antarmuka live
```

---

## 7. Penulis

**Devi Andini Sastro** — S1 Sistem Informasi, Universitas Gunadarma  
*IT & Data Management Intern — Tim Pengelolaan Data, Pusdatin Kementerian Perhubungan RI*  
Dibimbing oleh **Hendry Setiadi** (Ketua Tim Pengelolaan Data, Pusdatin Kemenhub RI)

- **Live Dashboard:** [deviandinisastro.github.io/proyeksi-nataru](https://deviandinisastro.github.io/proyeksi-nataru/)
- **GitHub:** [@deviandinisastro](https://github.com/deviandinisastro)
