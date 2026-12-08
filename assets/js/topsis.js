/* ========================================
   topsis.js — Algoritma TOPSIS
   Perankingan prioritas penerima bantuan
   ======================================== */

"use strict";

window.SPK = window.SPK || {};

// Bobot default (kesepakatan pakar) — akan ditimpa oleh Feature Importance RF
var DEFAULT_WEIGHTS = {
  pendapatanBulanan: 0.22,
  jumlahTangkapanBulan: 0.15,
  ukuranKapalGT: 0.10,
  jumlahTanggungan: 0.18,
  kategori3T: 0.15,
  riwayatBantuan: 0.12,
  kepemilikanRumah: 0.05,
  kepemilikanAlat: 0.03,
};

// Kriteria benefit (lebih tinggi nilai encoded = lebih prioritas menerima bantuan)
// - jumlahTanggungan: semakin banyak tanggungan -> lebih prioritas
// - kategori3T: Terdepan=3, Terluar=2, Tertinggal=1
// - kepemilikanRumah: Menumpang=2, Sewa=1, Milik=0
// - kepemilikanAlat: Tidak Punya=2, Sedikit=1, Lengkap=0
var BENEFIT_CRITERIA = [
  "jumlahTanggungan",
  "kategori3T",
  "kepemilikanRumah",
  "kepemilikanAlat",
];

// Semua kriteria yang dipakai TOPSIS
var TOPSIS_CRITERIA = [
  "pendapatanBulanan",
  "jumlahTangkapanBulan",
  "ukuranKapalGT",
  "jumlahTanggungan",
  "kategori3T",
  "riwayatBantuan",
  "kepemilikanRumah",
  "kepemilikanAlat",
];

// Jalankan TOPSIS lengkap (5 langkah)
function runTOPSIS(eligibleNelayan, weights, rfProbabilities) {
  weights = weights || DEFAULT_WEIGHTS;
  if (!eligibleNelayan || eligibleNelayan.length === 0) return [];

  var featureVectors = eligibleNelayan.map(window.SPK.RF.encodeFeature);
  var n = eligibleNelayan.length;
  var m = TOPSIS_CRITERIA.length;

  // Step 1: Normalisasi matriks (Euclidean normalization)
  // r_ij = x_ij / sqrt(sum(x_ij^2))
  var normalized = [];
  for (var i = 0; i < n; i++) normalized.push(new Array(m).fill(0));

  for (var j = 0; j < m; j++) {
    var criterion = TOPSIS_CRITERIA[j];
    var sumSquares = 0;
    for (var i = 0; i < n; i++) sumSquares += Math.pow(featureVectors[i][criterion], 2);
    var denom = Math.sqrt(sumSquares) || 1;
    for (var i = 0; i < n; i++) normalized[i][j] = featureVectors[i][criterion] / denom;
  }

  // Step 2: Matriks terbobot: v_ij = w_j * r_ij
  var weighted = [];
  for (var i = 0; i < n; i++) {
    weighted.push(new Array(m).fill(0));
    for (var j = 0; j < m; j++) weighted[i][j] = normalized[i][j] * weights[TOPSIS_CRITERIA[j]];
  }

  // Step 3: Solusi ideal positif (A+) dan negatif (A-)
  var aPlus = new Array(m).fill(0);
  var aMinus = new Array(m).fill(0);
  for (var j = 0; j < m; j++) {
    var criterion = TOPSIS_CRITERIA[j];
    var colValues = weighted.map(function (row) { return row[j]; });
    var isBenefit = BENEFIT_CRITERIA.indexOf(criterion) !== -1;
    if (isBenefit) {
      aPlus[j] = Math.max.apply(null, colValues);
      aMinus[j] = Math.min.apply(null, colValues);
    } else {
      aPlus[j] = Math.min.apply(null, colValues);
      aMinus[j] = Math.max.apply(null, colValues);
    }
  }

  // Step 4: Jarak Euclidean ke solusi ideal
  var dPlus = [];
  var dMinus = [];
  for (var i = 0; i < n; i++) {
    var sumPlus = 0;
    var sumMinus = 0;
    for (var j = 0; j < m; j++) {
      sumPlus += Math.pow(weighted[i][j] - aPlus[j], 2);
      sumMinus += Math.pow(weighted[i][j] - aMinus[j], 2);
    }
    dPlus.push(Math.sqrt(sumPlus));
    dMinus.push(Math.sqrt(sumMinus));
  }

  // Step 5: Closeness Coefficient Ci = di- / (di+ + di-)
  var ci = [];
  for (var i = 0; i < n; i++) {
    var denom = dPlus[i] + dMinus[i];
    ci.push(denom > 0 ? dMinus[i] / denom : 0);
  }

  // Bangun hasil dengan ranking
  var results = [];
  for (var i = 0; i < eligibleNelayan.length; i++) {
    var nelayan = eligibleNelayan[i];
    results.push({
      id: nelayan.id,
      nama: nelayan.nama,
      kabupaten: nelayan.kabupaten,
      kategori3T: nelayan.kategori3T,
      pendapatanBulanan: nelayan.pendapatanBulanan,
      jumlahTangkapanBulan: nelayan.jumlahTangkapanBulan,
      jumlahTanggungan: nelayan.jumlahTanggungan,
      ci: ci[i],
      diPlus: dPlus[i],
      diMinus: dMinus[i],
      rank: 0,
      prediksiRF: "Layak",
      probabilitasLayak: (rfProbabilities && rfProbabilities.get(nelayan.id)) || 1,
    });
  }

  // Sortir descending by Ci
  results.sort(function (a, b) { return b.ci - a.ci; });
  for (var i = 0; i < results.length; i++) results[i].rank = i + 1;

  return results;
}

// Expose ke global namespace
window.SPK.TOPSIS = {
  DEFAULT_WEIGHTS: DEFAULT_WEIGHTS,
  BENEFIT_CRITERIA: BENEFIT_CRITERIA,
  TOPSIS_CRITERIA: TOPSIS_CRITERIA,
  runTOPSIS: runTOPSIS,
};