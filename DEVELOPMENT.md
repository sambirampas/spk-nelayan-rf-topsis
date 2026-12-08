# 🛠 Panduan Pengembangan — SPK Hybrid RF-TOPSIS

Dokumen ini menjelaskan cara mengembangkan, memodifikasi, dan mendeploy aplikasi.

---

## 📋 Daftar Isi

1. [Arsitektur Aplikasi](#1-arsitektur-aplikasi)
2. [Setup Development Environment](#2-setup-development-environment)
3. [Struktur Kode & Namespace](#3-struktur-kode--namespace)
4. [Cara Modifikasi](#4-cara-modifikasi)
5. [Upload ke GitHub Pages](#5-upload-ke-github-pages)
6. [Alternatif Hosting](#6-alternatif-hosting)
7. [Troubleshooting](#7-troubleshooting)
8. [Roadmap Pengembangan](#8-roadmap-pengembangan)

---

## 1. Arsitektur Aplikasi

Aplikasi menggunakan **vanilla JavaScript** (tanpa framework) dengan pola **namespace modular**:

```
┌─────────────────────────────────────────────────┐
│                 index.html                       │
│   (Entry point — load CSS & JS dalam urutan)     │
└─────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────┐
│              assets/css/style.css                │
│        (Semua styling, tema, responsive)         │
└─────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────┐
│  assets/js/data.js  →  window.SPK.Data          │
│  • Generator 120 nelayan dummy                   │
│  • Formatters (Rupiah, angka, persen, tanggal)   │
│  • escapeHtml()                                  │
└─────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────┐
│  assets/js/rf.js  →  window.SPK.RF              │
│  • encodeFeature() — nelayan → feature vector    │
│  • trainRandomForest() — latih model             │
│  • predictTree() — prediksi satu tree            │
│  • FITUR_LIST, FITUR_LABEL — konstanta           │
└─────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────┐
│  assets/js/topsis.js  →  window.SPK.TOPSIS      │
│  • runTOPSIS() — 5 langkah TOPSIS lengkap        │
│  • DEFAULT_WEIGHTS — bobot pakar                 │
│  • BENEFIT_CRITERIA, TOPSIS_CRITERIA             │
└─────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────┐
│  assets/js/app.js  →  Logika aplikasi utama     │
│  • State management (var state)                  │
│  • Render 5 views: Dashboard, Data, RF,         │
│    TOPSIS, Laporan                               │
│  • Event handlers (onclick, dll)                 │
│  • Modal & Toast helpers                         │
└─────────────────────────────────────────────────┘
```

### Urutan Load Script (PENTING!)

Di `index.html`, script harus load dalam urutan ini:

```html
<script src="assets/js/data.js"></script>      <!-- 1. Data & formatters -->
<script src="assets/js/rf.js"></script>        <!-- 2. RF (butuh encodeFeature) -->
<script src="assets/js/topsis.js"></script>    <!-- 3. TOPSIS (butuh encodeFeature) -->
<script src="assets/js/app.js"></script>       <!-- 4. App (butuh semua di atas) -->
```

**Jangan ubah urutan ini!** Kalau diubah, fungsi akan `undefined` dan menu tidak bisa diklik.

---

## 2. Setup Development Environment

### Prasyarat

- **Browser modern** (Chrome, Firefox, Edge, Safari)
- **Text editor** — rekomendasi:
  - **VS Code** (gratis) + ekstensi: Live Server, ESLint, Prettier
  - **Sublime Text** atau **Atom** juga oke
- **Python 3** atau **PHP** (untuk server lokal, opsional tapi direkomendasikan)

### Cara Setup

```bash
# 1. Clone atau extract project
cd spk-nelayan

# 2. (Opsional) Jalankan server lokal
python3 -m http.server 8000

# 3. Buka di browser
# Kalau pakai server: http://localhost:8000
# Kalau langsung: double-click index.html

# 4. Buka DevTools (F12) untuk debugging
```

### VS Code + Live Server (Paling Nyaman)

1. Install VS Code: https://code.visualstudio.com
2. Install ekstensi **"Live Server"** oleh Ritwick Dey
3. Buka folder `spk-nelayan` di VS Code
4. Klik kanan `index.html` → **"Open with Live Server"**
5. Browser otomatis buka `http://127.0.0.1:5500`
6. Setiap kali save file, browser auto-reload

---

## 3. Struktur Kode & Namespace

### Namespace Pattern

Semua fungsi di-expose via `window.SPK`:

```javascript
// data.js
window.SPK = window.SPK || {};
window.SPK.Data = {
  generateNelayanDataset: function() { ... },
  formatRupiah: function(n) { ... },
  // ...
};

// rf.js
window.SPK.RF = {
  trainRandomForest: function(data, options) { ... },
  encodeFeature: function(n) { ... },
  FITUR_LIST: [...],
  // ...
};

// topsis.js
window.SPK.TOPSIS = {
  runTOPSIS: function(nelayan, weights, probs) { ... },
  DEFAULT_WEIGHTS: {...},
  // ...
};
```

### Di app.js

```javascript
var Data = window.SPK.Data;      // shortcut
var RF = window.SPK.RF;
var TOPSIS = window.SPK.TOPSIS;
```

### State Management

State global disimpan di `var state` di `app.js`:

```javascript
var state = {
  view: "dashboard",           // view aktif
  nelayan: [],                 // array data nelayan
  rfModel: null,               // model RF setelah training
  rfMetrics: null,             // metrik evaluasi RF
  rfPredictions: new Map(),    // hasil prediksi RF
  rfProbabilities: new Map(),  // probabilitas prediksi
  topsisResults: [],           // hasil ranking TOPSIS
  topsisWeights: {...},        // bobot kriteria
  topsisQuota: 30,             // jumlah penerima bantuan
  isTrainingRF: false,
  isRunningTOPSIS: false,
  config: { nTrees: 15, maxDepth: 5 },
  // Data view state
  dataPage: 1,
  dataPageSize: 10,
  dataSearch: "",
  dataFilterKab: "all",
  dataFilterKategori: "all",
  dataFilterLabel: "all",
};
```

---

## 4. Cara Modifikasi

### 4.1 Ganti Jumlah Data Dummy

**File:** `assets/js/app.js`, function `init()`

```javascript
// Default: 120 nelayan
state.nelayan = Data.generateNelayanDataset(120, 42);

// Ganti ke 500 nelayan:
state.nelayan = Data.generateNelayanDataset(500, 42);
```

### 4.2 Tambah Kriteria Baru

Misalnya ingin tambah kriteria `pendidikan`:

**Langkah 1 — `assets/js/data.js`:** Tambah field di object nelayan:

```javascript
dataset.push({
  // ... field lainnya
  pendidikan: pick(rng, ["SD", "SMP", "SMA", "Tidak Sekolah"]),
  // ...
});
```

**Langkah 2 — `assets/js/rf.js`:** Tambah ke FITUR_LIST & FITUR_LABEL:

```javascript
var FITUR_LIST = [
  // ... fitur lainnya
  "pendidikan",
];

var FITUR_LABEL = {
  // ...
  pendidikan: "Tingkat Pendidikan",
};
```

**Langkah 3 — `assets/js/rf.js`:** Tambah encoding di `encodeFeature()`:

```javascript
function encodeFeature(n) {
  return {
    // ... field lainnya
    pendidikan: n.pendidikan === "Tidak Sekolah" ? 0 : (n.pendidikan === "SD" ? 1 : n.pendidikan === "SMP" ? 2 : 3),
  };
}
```

**Langkah 4 — `assets/js/topsis.js`:** Tambah ke TOPSIS_CRITERIA & tentukan benefit/cost:

```javascript
var TOPSIS_CRITERIA = [
  // ... kriteria lainnya
  "pendidikan",
];

// Jika pendidikan rendah = lebih prioritas (cost):
// Tidak perlu tambah ke BENEFIT_CRITERIA (otomatis dianggap cost)

// Jika pendidikan tinggi = lebih prioritas (benefit):
var BENEFIT_CRITERIA = ["jumlahTanggungan", "kategori3T", "pendidikan"];
```

**Langkah 5 — `assets/js/app.js`:** Tambah input di form `openFormModal()`:

```javascript
// Tambah di dalam form-grid:
'<div class="form-field"><label class="form-label">Pendidikan</label><select class="form-control" name="pendidikan"><option>Tidak Sekolah</option><option>SD</option><option>SMP</option><option>SMA</option></select></div>'
```

Dan tambah di `submitForm()`:
```javascript
var data = {
  // ...
  pendidikan: fd.get("pendidikan"),
};
```

### 4.3 Ganti Warna Tema

**File:** `assets/css/style.css`, bagian `:root`:

```css
:root {
  --primary: oklch(0.45 0.13 195);     /* Warna utama — ganti di sini */
  --primary-fg: oklch(0.985 0.01 195);
  --bg: oklch(0.985 0.005 200);        /* Background */
  --fg: oklch(0.18 0.04 195);          /* Text color */
  --card: #ffffff;                      /* Card background */
  --border: oklch(0.9 0.02 195);       /* Border */
  --success: oklch(0.65 0.16 165);     /* Hijau */
  --warning: oklch(0.7 0.18 95);       /* Kuning */
  --danger: oklch(0.6 0.18 30);        /* Merah */
  /* ... */
}
```

### 4.4 Pakai Data Asli dari DKP/BPS

**Langkah 1:** Konversi data Excel ke JSON dengan struktur:

```json
[
  {
    "id": "NEL-0001",
    "nama": "Yohanes Bala",
    "nik": "5270...",
    "jenisKelamin": "Laki-laki",
    "usia": 45,
    "kabupaten": "Kupang",
    "kecamatan": "Kelapa Lima",
    "desa": "Oebelo",
    "pendapatanBulanan": 800000,
    "jumlahTangkapanBulan": 30,
    "jenisKapal": "Perahu Kecil",
    "ukuranKapalGT": 1,
    "jumlahTanggungan": 5,
    "kategori3T": "Terluar",
    "riwayatBantuan": false,
    "kepemilikanRumah": "Sewa",
    "kepemilikanAlat": "Sedikit",
    "tahunData": 2024,
    "labelManual": "Layak"
  }
]
```

**Langkah 2:** Simpan sebagai `data-asli.json` di root folder.

**Langkah 3:** Edit `assets/js/app.js`, function `init()`:

```javascript
// Ganti baris ini:
state.nelayan = Data.generateNelayanDataset(120, 42);

// Menjadi:
fetch('data-asli.json')
  .then(function(r) { return r.json(); })
  .then(function(data) {
    state.nelayan = data;
    render();
  })
  .catch(function(err) {
    console.error('Gagal load data:', err);
    showToast('Gagal load data, pakai dummy', 'error');
    state.nelayan = Data.generateNelayanDataset(120, 42);
    render();
  });
```

### 4.5 Tambah Modul/View Baru

**Langkah 1:** Tambah di `NAV_ITEMS` (app.js):

```javascript
var NAV_ITEMS = [
  // ... item lainnya
  { key: "analisis", label: "Analisis Lanjutan", icon: iconBrain() },
];
```

**Langkah 2:** Buat function render:

```javascript
function renderAnalisis() {
  return '<div class="page-header"><div><div class="page-title">' + iconBrain() + ' Analisis Lanjutan</div></div></div>' +
         '<div class="card"><div class="card-body">Konten modul baru di sini</div></div>';
}
```

**Langkah 3:** Daftarkan di function `render()`:

```javascript
var views = {
  dashboard: renderDashboard,
  data: renderData,
  klasifikasi: renderKlasifikasi,
  ranking: renderRanking,
  laporan: renderLaporan,
  analisis: renderAnalisis,  // tambah di sini
};
```

**Langkah 4:** Tambah title di `setView()`:

```javascript
var titles = {
  // ...
  analisis: "Analisis Lanjutan",
};
```

### 4.6 Simpan Data ke Server (Persistence)

Jika ingin data tersimpan permanen, buat file `save.php`:

```php
<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

$dataFile = __DIR__ . '/data.json';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (file_exists($dataFile)) echo file_get_contents($dataFile);
    else echo json_encode(['nelayan' => []]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = file_get_contents('php://input');
    if (file_put_contents($dataFile, $input)) {
        echo json_encode(['success' => true]);
    } else {
        http_response_code(500);
        echo json_encode(['error' => 'Failed to save']);
    }
    exit;
}
```

Lalu di app.js, panggil saat data berubah:

```javascript
function saveToServer() {
  fetch('save.php', {
    method: 'POST',
    body: JSON.stringify({ nelayan: state.nelayan })
  });
}
```

---

## 5. Upload ke GitHub Pages

### Langkah 1: Buat Repository

1. Buka https://github.com/new
2. **Repository name:** `spk-nelayan` (bebas)
3. Pilih **Public**
4. Klik **Create repository**

### Langkah 2: Upload File

**Via Web (Paling Mudah):**

1. Klik **"Add file"** → **"Upload files"**
2. Upload **SEMUA** isi folder `spk-nelayan/`:
   - `index.html`
   - `.nojekyll` (file kosong, WAJIB!)
   - `assets/` (folder lengkap dengan isinya)
   - `README.md`
3. Commit message: `Upload SPK Hybrid RF-TOPSIS`
4. Klik **"Commit changes"**

**Via Git Command:**

```bash
git clone https://github.com/USERNAME/spk-nelayan.git
cd spk-nelayan

# Copy semua file dari spk-nelayan/ ke sini
cp -r /path/ke/spk-nelayan/* .

git add .
git commit -m "Upload SPK Hybrid RF-TOPSIS"
git push
```

### Langkah 3: Aktifkan GitHub Pages

1. Tab **Settings** → sidebar kiri **Pages**
2. **Source:** "Deploy from a branch"
3. **Branch:** `main` → folder `/ (root)` → **Save**
4. Tunggu 1-5 menit
5. Akses: `https://USERNAME.github.io/spk-nelayan/`

### ⚠ Penting: File `.nojekyll`

File `.nojekyll` (kosong) **WAJIB** ada di root repo. Fungsinya:
- Menonaktifkan Jekyll processing di GitHub Pages
- Tanpa file ini, file JS kadang tidak ter-load dengan benar

---

## 6. Alternatif Hosting

### Netlify (Paling Mudah — Drag & Drop)

1. Buka https://app.netlify.com/drop
2. Drag & drop folder `spk-nelayan/` ke halaman tersebut
3. Selesai! Dapat URL seperti `https://random-name.netlify.app`

### Vercel

```bash
npm i -g vercel
cd spk-nelayan
vercel
```

### Surge.sh

```bash
npm i -g surge
cd spk-nelayan
surge
```

### Hosting PHP/Shared Hosting (cPanel)

1. Zip semua isi folder `spk-nelayan/`
2. Upload via cPanel File Manager ke `public_html/`
3. Extract
4. Akses: `https://domain-anda.com/`

---

## 7. Troubleshooting

### Menu tidak bisa diklik

**Kemungkinan penyebab:**

1. **File JS tidak ter-load** — cek Console (F12), cari error 404
2. **Urutan script salah** — pastikan load: data.js → rf.js → topsis.js → app.js
3. **Konflik nama fungsi** — pastikan tidak ada duplikat

**Solusi cepat:** Gunakan versi single-file di `backup-single-file/index.html`

### Dark mode tidak tersimpan

**Penyebab:** Browser membatasi `localStorage` di protocol `file://`

**Solusi:** Pakai server lokal (lihat Opsi B di README)

### Tampilan tidak responsive di mobile

**Kemungkinan:** Browser cache

**Solusi:** Hard refresh — `Ctrl + Shift + R` (Win/Linux) atau `Cmd + Shift + R` (Mac)

### Hasil RF berubah setiap training

**Penyebab:** RF menggunakan random sampling

**Solusi:** Gunakan seed yang sama. Saat ini seed=42 (reproducible). Untuk variasi, ganti seed di `init()`:

```javascript
state.nelayan = Data.generateNelayanDataset(120, Date.now()); // seed acak
```

### Akurasi RF rendah (< 80%)

**Solusi:**

1. Tambah jumlah pohon (n_trees): 15 → 25 → 50
2. Tambah max depth: 5 → 7 → 10
3. Tambah jumlah data dummy: 120 → 200 → 500
4. Pastikan label `labelManual` konsisten dengan kriteria

---

## 8. Roadmap Pengembangan

Sesuai proposal penelitian (TKT 4-5 → 6-7):

### Prioritas Tinggi
- [ ] **Integrasi data asli** dari DKP & BPS NTT (CSV/Excel → JSON)
- [ ] **Export Excel/CSV** hasil ranking (pakai SheetJS)
- [ ] **Login & multi-user** (Admin DKP, Operator, Viewer)
- [ ] **Database persisten** (Firebase, Supabase, atau MySQL)

### Prioritas Menengah
- [ ] **Peta interaktif** (Leaflet.js) — sebaran penerima per desa
- [ ] **Modul UAT** dengan instrumen SUS (System Usability Scale)
- [ ] **Comparison** dengan metode SAW/AHP
- [ ] **Audit trail** — log perubahan data & hasil klasifikasi

### Fitur Lanjutan
- [ ] **Import batch data** — upload CSV/Excel dari UI
- [ ] **Auto re-training** — latih ulang RF saat data baru ditambah
- [ ] **REST API** untuk integrasi sistem dinas
- [ ] **Mobile app companion** untuk field survey

### Optimasi Algoritma
- [ ] **GridSearchCV** untuk hyperparameter tuning otomatis
- [ ] **Cross-validation** 5-fold atau 10-fold
- [ ] **Stratified sampling** untuk data tidak seimbang
- [ ] **Ensemble** dengan XGBoost / LightGBM

---

## 📚 Referensi

1. Biau G, Scornet E. A random forest guided tour. Test. 2016;25(2):197-227.
2. Çelikbilek Y, Tüysüz F. An in-depth review of theory of the TOPSIS method. J Manag Anal. 2020;7(2):281-300.
3. Zavadskas EK, Podvezko V. Integrated determination of objective criteria weights in MCDM. Int J Inf Technol Decis Mak. 2016;15(2):267-83.

---

**Versi:** 3.0.0 • Oktober 2026
