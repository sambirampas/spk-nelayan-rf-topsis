# 📦 SPK Hybrid RF-TOPSIS — Package Lengkap

**Sistem Pendukung Keputusan Hybrid berbasis Random Forest dan TOPSIS** untuk evaluasi dan optimalisasi distribusi bantuan nelayan wilayah 3T Provinsi NTT.

Penelitian oleh: **Muhamad Fauzi, S.Kom., M.Kom.** — Universitas Muhammadiyah Kupang.

---

## 📁 Struktur Package

```
spk-nelayan/
├── index.html                  ← ENTRY POINT (buka file ini di browser)
├── .nojekyll                    ← Wajib untuk GitHub Pages
├── README.md                    ← File ini (panduan singkat)
├── DEVELOPMENT.md              ← Panduan pengembangan lengkap
├── assets/
│   ├── css/
│   │   └── style.css           ← Semua styling (tema teal/cyan)
│   └── js/
│       ├── data.js             ← Generator dataset + formatters
│       ├── rf.js               ← Algoritma Random Forest
│       ├── topsis.js           ← Algoritma TOPSIS
│       └── app.js              ← Logika aplikasi + UI rendering
├── backup-single-file/
│   └── index.html              ← Backup: semua kode dalam 1 file
└── docs/
    └── (kosong, untuk dokumentasi tambahan)
```

---

## 🚀 Cara Pakai

### Opsi A — Buka Langsung di Browser (Paling Cepat)

1. Extract zip ke folder mana saja
2. Buka folder `spk-nelayan/`
3. **Double-click `index.html`** → otomatis terbuka di browser
4. Selesai!

### Opsi B — Pakai Server Lokal (Direkomendasikan untuk development)

```bash
# Python (paling mudah, sudah ada di Linux/Mac):
cd spk-nelayan
python3 -m http.server 8000

# Atau pakai PHP:
php -S localhost:8000

# Atau pakai Node.js:
npx http-server -p 8000
```

Buka browser ke `http://localhost:8000`

### Opsi C — Upload ke GitHub Pages

Lihat panduan lengkap di **DEVELOPMENT.md** bagian "Upload ke GitHub Pages".

---

## 🎯 Modul yang Tersedia

| # | Modul | Fungsi |
|---|-------|--------|
| 1 | **Dashboard** | Ringkasan statistik, status pipeline, top 10 prioritas |
| 2 | **Data Nelayan** | CRUD lengkap (tambah/edit/hapus), filter, search, pagination |
| 3 | **Klasifikasi RF** | Training Random Forest, Confusion Matrix, Feature Importance |
| 4 | **Perankingan TOPSIS** | Ranking prioritas dengan bobot data-driven dari RF |
| 5 | **Laporan** | Rapor lengkap, bisa dicetak/save PDF |

---

## 🧠 Algoritma yang Diimplementasikan

### Random Forest (`assets/js/rf.js`)
- Bootstrap sampling dengan pengembalian
- Decision Tree dengan **Gini impurity** splitting criterion
- Feature subset random selection (sqrt dari total fitur)
- Recursive splitting dengan stopping conditions
- Voting mayoritas untuk klasifikasi
- **Feature Importance** dari akumulasi Gini reduction
- Evaluasi: Accuracy, Precision, Recall, F1, Confusion Matrix

### TOPSIS (`assets/js/topsis.js`)
5 langkah standar TOPSIS:
1. **Normalisasi matriks** — Euclidean: `r_ij = x_ij / sqrt(sum(x_ij^2))`
2. **Matriks terbobot** — `v_ij = w_j × r_ij` (bobot dari RF)
3. **Solusi ideal** — A+ (max benefit, min cost) & A-
4. **Jarak Euclidean** — `di+` ke A+ dan `di-` ke A-
5. **Closeness Coefficient** — `Ci = di- / (di+ + di-)`

---

## 🎨 Tema & Fitur

- ✅ **Responsive** — mobile-first, sidebar jadi hamburger di mobile
- ✅ **Dark mode** — klik ikon matahari/bulan di pojok kanan atas
- ✅ **Print-friendly** — laporan bisa langsung di-print/save PDF
- ✅ **Tanpa dependency** — semua SVG icon & chart dibuat sendiri
- ✅ **Tema laut** — teal/cyan/emerald (sesuai konteks maritime)

---

## 👥 Tim Peneliti

- **Ketua:** Muhamad Fauzi, S.Kom., M.Kom. (NUPTK: 8844775676130232)
- **Anggota:** Sarwono, Mahibuna M. Said, Jumiati Dapat Balawala
- **Institusi:** Universitas Muhammadiyah Kupang — FISIP — Ilmu Politik
- **Target publikasi:** Jurnal Ilmiah Perikanan dan Kelautan (SINTA 2)

---

## 📚 Dokumentasi Lengkap

Untuk panduan pengembangan, modifikasi, dan deployment, baca:
- **[DEVELOPMENT.md](./DEVELOPMENT.md)** — panduan lengkap mengembangkan aplikasi

---

## 📄 Lisensi

Prototipe penelitian dana internal Universitas Muhammadiyah Kupang. TKT 4-5. Bebas dikembangkan untuk keperluan akademik.

---

**Versi:** 3.0.0 (Package Lengkap) • Oktober 2026
