/* ========================================
   data.js — Generator dataset nelayan NTT
   Berisi:
   - Konstanta (kabupaten, nama)
   - Function generateNelayanDataset()
   - Helper formatting (Rupiah, angka, persen, tanggal)
   ======================================== */

"use strict";

// Namespace global untuk menghindari konflik
window.SPK = window.SPK || {};

// Daftar kabupaten pesisir NTT dengan kategori 3T
var KABUPATEN_NTT = [
  { nama: "Kupang", kategori3T: "Terluar", kecamatan: ["Kelapa Lima", "Alak", "Maulafa", "Oebobo"] },
  { nama: "Rote Ndao", kategori3T: "Terdepan", kecamatan: ["Lobalain", "Rote Barat Daya", "Rote Timur", "Rote Barat Laut"] },
  { nama: "Sabu Raijua", kategori3T: "Terdepan", kecamatan: ["Sabu Barat", "Sabu Timur", "Raijua", "Sabu Tengah"] },
  { nama: "Alor", kategori3T: "Terluar", kecamatan: ["Alor Selatan", "Alor Barat", "Kabola", "Alor Timur Laut"] },
  { nama: "Lembata", kategori3T: "Terluar", kecamatan: ["Lewolein", "Ile Ape", "Nagaleweng", "Omesuri"] },
  { nama: "Flores Timur", kategori3T: "Tertinggal", kecamatan: ["Larantuka", "Solor Selatan", "Wulanggitang", "Tanah Putih"] },
  { nama: "Sikka", kategori3T: "Tertinggal", kecamatan: ["Maumere", "Paga", "Wolowerang", "Tana Wawo"] },
  { nama: "Ende", kategori3T: "Tertinggal", kecamatan: ["Ende Selatan", "Ende Utara", "Wolowaru", "Ndona"] },
  { nama: "Manggarai Barat", kategori3T: "Tertinggal", kecamatan: ["Labuan Bajo", "Komodo", "Sano Nggoang", "Kuwo"] },
  { nama: "Sumba Timur", kategori3T: "Tertinggal", kecamatan: ["Waingapu", "Kahaungu Eti", "Lewa", "Mauramba"] },
];

var NAMA_DEPAN = [
  "Yohanes", "Petrus", "Agustinus", "Benediktus", "Alo", "Maximus", "Yosef", "Anton",
  "Martinus", "Ferdinandus", "Dominikus", "Paulus", "Fransiskus", "Gabriel", "Ignatius",
  "Maria", "Theresia", "Anastasia", "Magdalena", "Veronika", "Rosa", "Agatha",
  "Margarita", "Bernadeta", "Lusia", "Cecilia", "Florensia", "Aurelia", "Dolorosa",
  "Yosefa", "Klara", "Marta", "Suzana", "Regina", "Helena", "Stefani",
];

var NAMA_BELAKANG = [
  "Bala", "Manu", "Lami", "Deta", "Sabi", "Ratu", "Lango", "Tao", "Hadi", "Bedu",
  "Mbolu", "Watu", "Bunga", "Sae", "Laka", "Rebi", "Haba", "Keo", "Sina", "Loro",
  "Mbeo", "Tani", "Wolo", "Leki", "Doho", "Penu", "Rebo", "Bhaga", "Nara", "Leo",
  "Mau", "Bedu", "Laki", "Repa",
];

// Pseudo-random dengan seed (reproducible)
function mulberry32(seed) {
  return function () {
    var t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
function rngInt(rng, min, max) { return Math.floor(rng() * (max - min + 1)) + min; }

// Generator dataset utama — 120 nelayan dummy yang realistis
function generateNelayanDataset(jumlah, seed) {
  jumlah = jumlah || 120;
  seed = seed || 42;
  var rng = mulberry32(seed);
  var dataset = [];

  for (var i = 0; i < jumlah; i++) {
    var kab = pick(rng, KABUPATEN_NTT);
    var kec = pick(rng, kab.kecamatan);
    var desa = "Desa " + pick(rng, ["Oebelo", "Tuapukan", "Tesbatan", "Baun", "Bokonusu", "Tanseh", "Naibonat", "Tarus", "Batakte", "Merdeka", "Belo", "Lifuleo", "Sainiup", "Manulai"]);

    // Tingkat kesejahteraan: 0=mampu, 1=menengah, 2=miskin
    var tingkat = rng() < 0.55 ? 2 : (rng() < 0.7 ? 1 : 0);

    var pendapatan, tangkapan, jenisKapal, ukuranGT, rumah, alat;
    if (tingkat === 0) {
      pendapatan = rngInt(rng, 1500000, 4500000);
      tangkapan = rngInt(rng, 80, 250);
      jenisKapal = pick(rng, ["Kapal Motor Sedang", "Kapal Motor Kecil", "Kapal Motor Kecil"]);
      rumah = pick(rng, ["Milik", "Milik", "Sewa"]);
      alat = pick(rng, ["Lengkap", "Lengkap", "Sedikit"]);
    } else if (tingkat === 1) {
      pendapatan = rngInt(rng, 800000, 1800000);
      tangkapan = rngInt(rng, 30, 100);
      jenisKapal = pick(rng, ["Perahu Kecil", "Kapal Motor Kecil", "Perahu Kecil"]);
      rumah = pick(rng, ["Milik", "Sewa", "Menumpang"]);
      alat = pick(rng, ["Sedikit", "Sedikit", "Tidak Punya"]);
    } else {
      pendapatan = rngInt(rng, 350000, 950000);
      tangkapan = rngInt(rng, 5, 50);
      jenisKapal = pick(rng, ["Tanpa Kapal", "Perahu Kecil", "Tanpa Kapal"]);
      rumah = pick(rng, ["Sewa", "Menumpang", "Menumpang"]);
      alat = pick(rng, ["Tidak Punya", "Tidak Punya", "Sedikit"]);
    }

    // Ukuran kapal berdasarkan jenis
    if (jenisKapal === "Perahu Kecil") ukuranGT = rng() < 0.5 ? 1 : 2;
    else if (jenisKapal === "Kapal Motor Kecil") ukuranGT = rngInt(rng, 3, 8);
    else if (jenisKapal === "Kapal Motor Sedang") ukuranGT = rngInt(rng, 10, 25);
    else ukuranGT = 0;

    var tanggungan = rngInt(rng, 2, 9);
    var riwayatBantuan = rng() < 0.35;

    // Tentukan label manual (ground truth DKP) berdasarkan skor kelayakan
    var skor = 0;
    if (pendapatan < 1000000) skor += 3;
    else if (pendapatan < 1800000) skor += 2;
    else if (pendapatan < 3000000) skor += 1;

    if (tanggungan >= 5) skor += 2;
    else if (tanggungan >= 3) skor += 1;

    if (ukuranGT <= 2) skor += 2;
    else if (ukuranGT <= 8) skor += 1;

    if (!riwayatBantuan) skor += 1;
    if (alat === "Tidak Punya") skor += 2;
    else if (alat === "Sedikit") skor += 1;
    if (rumah !== "Milik") skor += 1;
    if (kab.kategori3T === "Terdepan") skor += 1;

    var labelManual = skor >= 5 ? "Layak" : "Tidak Layak";

    var nama = pick(rng, NAMA_DEPAN) + " " + pick(rng, NAMA_BELAKANG);
    var isLaki = rng() < 0.78;
    var nik = "52" + rngInt(rng, 70, 79) + String(rngInt(rng, 1, 12)).padStart(2, "0") + String(rngInt(rng, 1, 31)).padStart(2, "0") + String(rngInt(rng, 1, 12)).padStart(2, "0") + String(i + 1).padStart(4, "0");

    dataset.push({
      id: "NEL-" + String(i + 1).padStart(4, "0"),
      nama: nama,
      nik: nik,
      jenisKelamin: isLaki ? "Laki-laki" : "Perempuan",
      usia: rngInt(rng, 22, 65),
      kabupaten: kab.nama,
      kecamatan: kec,
      desa: desa,
      pendapatanBulanan: pendapatan,
      jumlahTangkapanBulan: tangkapan,
      jenisKapal: jenisKapal,
      ukuranKapalGT: ukuranGT,
      jumlahTanggungan: tanggungan,
      kategori3T: kab.kategori3T,
      riwayatBantuan: riwayatBantuan,
      kepemilikanRumah: rumah,
      kepemilikanAlat: alat,
      tahunData: 2024,
      labelManual: labelManual,
    });
  }

  return dataset;
}

/* ===== Formatters ===== */
function formatRupiah(n) {
  return "Rp " + new Intl.NumberFormat("id-ID").format(n);
}
function formatRupiahShort(n) {
  if (n >= 1000000) return "Rp " + (n / 1000000).toFixed(1) + " jt";
  if (n >= 1000) return "Rp " + (n / 1000).toFixed(0) + " rb";
  return "Rp " + n;
}
function formatNumber(n, d) {
  d = d || 0;
  return new Intl.NumberFormat("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
}
function formatPercent(n, d) {
  d = d === undefined ? 1 : d;
  return (n * 100).toFixed(d) + "%";
}
function formatDateID(date) {
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(date);
}
function escapeHtml(s) {
  if (!s) return "";
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

// Expose ke global namespace
window.SPK.Data = {
  KABUPATEN_NTT: KABUPATEN_NTT,
  NAMA_DEPAN: NAMA_DEPAN,
  NAMA_BELAKANG: NAMA_BELAKANG,
  generateNelayanDataset: generateNelayanDataset,
  formatRupiah: formatRupiah,
  formatRupiahShort: formatRupiahShort,
  formatNumber: formatNumber,
  formatPercent: formatPercent,
  formatDateID: formatDateID,
  escapeHtml: escapeHtml,
};
