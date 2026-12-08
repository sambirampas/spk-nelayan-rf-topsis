/* ========================================
   rf.js — Algoritma Random Forest (Seeded / Reproducible)
   Klasifikasi Layak / Tidak Layak nelayan
   ======================================== */

"use strict";

window.SPK = window.SPK || {};

// Daftar 8 fitur tabular untuk klasifikasi
var FITUR_LIST = [
  "pendapatanBulanan",
  "jumlahTangkapanBulan",
  "ukuranKapalGT",
  "jumlahTanggungan",
  "kategori3T",
  "riwayatBantuan",
  "kepemilikanRumah",
  "kepemilikanAlat",
];

var FITUR_LABEL = {
  pendapatanBulanan: "Pendapatan Bulanan",
  jumlahTangkapanBulan: "Jumlah Tangkapan (kg/bln)",
  ukuranKapalGT: "Ukuran Kapal (GT)",
  jumlahTanggungan: "Jumlah Tanggungan",
  kategori3T: "Kategori Wilayah 3T",
  riwayatBantuan: "Riwayat Bantuan",
  kepemilikanRumah: "Kepemilikan Rumah",
  kepemilikanAlat: "Kepemilikan Alat Tangkap",
};

// Pseudo-random number generator dengan seed (reproducible)
function mulberry32(seed) {
  return function () {
    var t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pengacakan array menggunakan algoritma Fisher-Yates dengan RNG ter-seed
function shuffleWithRng(arr, rng) {
  var copy = arr.slice();
  for (var i = copy.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

// Encode nelayan → feature vector numerik
function encodeFeature(n) {
  return {
    pendapatanBulanan: n.pendapatanBulanan,
    jumlahTangkapanBulan: n.jumlahTangkapanBulan,
    ukuranKapalGT: n.ukuranKapalGT,
    jumlahTanggungan: n.jumlahTanggungan,
    kategori3T: n.kategori3T === "Terdepan" ? 3 : (n.kategori3T === "Terluar" ? 2 : 1),
    riwayatBantuan: n.riwayatBantuan ? 1 : 0,
    kepemilikanRumah: n.kepemilikanRumah === "Milik" ? 0 : (n.kepemilikanRumah === "Sewa" ? 1 : 2),
    kepemilikanAlat: n.kepemilikanAlat === "Lengkap" ? 0 : (n.kepemilikanAlat === "Sedikit" ? 1 : 2),
  };
}

// Gini impurity — ukuran ketidakmurnian split
function gini(labels) {
  if (labels.length === 0) return 0;
  var layak = 0;
  for (var i = 0; i < labels.length; i++) if (labels[i] === "Layak") layak++;
  var p = layak / labels.length;
  return 1 - p * p - (1 - p) * (1 - p);
}

// Cari split terbaik untuk satu fitur
function findBestSplit(features, labels, feature) {
  if (features.length === 0) return null;
  var values = features.map(function (f) { return f[feature]; }).slice().sort(function (a, b) { return a - b; });
  var uniqueValues = [];
  for (var i = 0; i < values.length; i++) {
    if (uniqueValues.indexOf(values[i]) === -1) uniqueValues.push(values[i]);
  }
  if (uniqueValues.length < 2) return null;

  var parentGini = gini(labels);
  var bestThreshold = uniqueValues[0];
  var bestReduction = -1;

  for (var i = 0; i < uniqueValues.length - 1; i++) {
    var threshold = (uniqueValues[i] + uniqueValues[i + 1]) / 2;
    var leftLabels = [];
    var rightLabels = [];
    for (var j = 0; j < features.length; j++) {
      if (features[j][feature] <= threshold) leftLabels.push(labels[j]);
      else rightLabels.push(labels[j]);
    }
    if (leftLabels.length === 0 || rightLabels.length === 0) continue;
    var n = labels.length;
    var weightedGini = (leftLabels.length / n) * gini(leftLabels) + (rightLabels.length / n) * gini(rightLabels);
    var reduction = parentGini - weightedGini;
    if (reduction > bestReduction) {
      bestReduction = reduction;
      bestThreshold = threshold;
    }
  }
  return { threshold: bestThreshold, giniReduction: bestReduction };
}

// Bangun decision tree secara recursive
function buildTree(features, labels, availableFeatures, depth, maxDepth, minSamplesSplit, importanceAcc, rng) {
  var layakCount = 0;
  for (var i = 0; i < labels.length; i++) if (labels[i] === "Layak") layakCount++;
  var majorityClass = layakCount >= labels.length / 2 ? "Layak" : "Tidak Layak";

  // Stopping conditions
  if (depth >= maxDepth || labels.length < minSamplesSplit || gini(labels) === 0 || availableFeatures.length === 0) {
    return { prediction: majorityClass, samples: labels.length };
  }

  // Pilih subset fitur acak (sqrt dari total) secara konsisten dengan rng
  var subsetSize = Math.max(2, Math.floor(Math.sqrt(FITUR_LIST.length)));
  var shuffled = shuffleWithRng(availableFeatures, rng);
  var featuresToTry = shuffled.slice(0, subsetSize);

  var bestFeature = null;
  var bestSplit = null;
  for (var i = 0; i < featuresToTry.length; i++) {
    var feat = featuresToTry[i];
    var split = findBestSplit(features, labels, feat);
    if (split && (!bestSplit || split.giniReduction > bestSplit.giniReduction)) {
      bestSplit = split;
      bestFeature = feat;
    }
  }

  if (!bestFeature || !bestSplit || bestSplit.giniReduction <= 0) {
    return { prediction: majorityClass, samples: labels.length };
  }

  // Akumulasi feature importance
  importanceAcc[bestFeature] = (importanceAcc[bestFeature] || 0) + bestSplit.giniReduction * labels.length;

  var leftFeatures = [], leftLabels = [], rightFeatures = [], rightLabels = [];
  for (var i = 0; i < features.length; i++) {
    if (features[i][bestFeature] <= bestSplit.threshold) {
      leftFeatures.push(features[i]);
      leftLabels.push(labels[i]);
    } else {
      rightFeatures.push(features[i]);
      rightLabels.push(labels[i]);
    }
  }

  return {
    feature: bestFeature,
    threshold: bestSplit.threshold,
    samples: labels.length,
    giniReduction: bestSplit.giniReduction,
    left: buildTree(leftFeatures, leftLabels, availableFeatures, depth + 1, maxDepth, minSamplesSplit, importanceAcc, rng),
    right: buildTree(rightFeatures, rightLabels, availableFeatures, depth + 1, maxDepth, minSamplesSplit, importanceAcc, rng),
  };
}

// Prediksi dengan satu tree
function predictTree(node, feature) {
  if (node.prediction !== undefined) return node.prediction;
  if (node.feature && node.threshold !== undefined) {
    if (feature[node.feature] <= node.threshold) return predictTree(node.left, feature);
    return predictTree(node.right, feature);
  }
  return "Tidak Layak";
}

// Bootstrap sampling dengan pengembalian (seeded)
function bootstrapSample(arr, rng) {
  var result = [];
  var n = arr.length;
  for (var i = 0; i < n; i++) result.push(arr[Math.floor(rng() * n)]);
  return result;
}

// Latih model Random Forest
function trainRandomForest(data, options) {
  options = options || {};
  var nTrees = options.nTrees || 15;
  var maxDepth = options.maxDepth || 5;
  var minSamplesSplit = options.minSamplesSplit || 4;
  var trainRatio = options.trainRatio || 0.8;
  var seed = options.seed !== undefined ? options.seed : 42;
  var rng = mulberry32(seed);

  // Shuffle data secara konsisten
  var shuffled = shuffleWithRng(data, rng);
  var trainSize = Math.floor(shuffled.length * trainRatio);
  var trainData = shuffled.slice(0, trainSize);
  var testData = shuffled.slice(trainSize);

  var trainFeatures = trainData.map(encodeFeature);
  var trainLabels = trainData.map(function (n) { return n.labelManual; });

  var trees = [];
  var importanceAcc = {};
  for (var i = 0; i < FITUR_LIST.length; i++) importanceAcc[FITUR_LIST[i]] = 0;

  // Bangun nTrees pohon dengan bootstrap sampling
  for (var t = 0; t < nTrees; t++) {
    var bootIdx = bootstrapSample(trainData.map(function (_, i) { return i; }), rng);
    var bootFeatures = bootIdx.map(function (i) { return trainFeatures[i]; });
    var bootLabels = bootIdx.map(function (i) { return trainLabels[i]; });
    trees.push(buildTree(bootFeatures, bootLabels, FITUR_LIST.slice(), 0, maxDepth, minSamplesSplit, importanceAcc, rng));
  }

  // Normalisasi feature importance (0-1)
  var totalImportance = 0;
  for (var k in importanceAcc) totalImportance += importanceAcc[k];
  var featureImportance = {};
  for (var i = 0; i < FITUR_LIST.length; i++) {
    var f = FITUR_LIST[i];
    featureImportance[f] = totalImportance > 0 ? importanceAcc[f] / totalImportance : 0;
  }

  // Prediksi seluruh data
  var predictions = new Map();
  var probabilities = new Map();
  for (var j = 0; j < data.length; j++) {
    var nelayan = data[j];
    var fv = encodeFeature(nelayan);
    var layakVotes = 0;
    for (var t = 0; t < trees.length; t++) {
      if (predictTree(trees[t], fv) === "Layak") layakVotes++;
    }
    var probLayak = layakVotes / trees.length;
    probabilities.set(nelayan.id, probLayak);
    predictions.set(nelayan.id, probLayak >= 0.5 ? "Layak" : "Tidak Layak");
  }

  // Confusion Matrix pada test set
  var cm = { tp: 0, fp: 0, tn: 0, fn: 0 };
  for (var i = 0; i < testData.length; i++) {
    var n = testData[i];
    var pred = predictions.get(n.id);
    var actual = n.labelManual;
    if (pred === "Layak" && actual === "Layak") cm.tp++;
    else if (pred === "Layak" && actual === "Tidak Layak") cm.fp++;
    else if (pred === "Tidak Layak" && actual === "Tidak Layak") cm.tn++;
    else if (pred === "Tidak Layak" && actual === "Layak") cm.fn++;
  }

  var accuracy = (cm.tp + cm.tn) / Math.max(1, cm.tp + cm.fp + cm.tn + cm.fn);
  var precision = cm.tp / Math.max(1, cm.tp + cm.fp);
  var recall = cm.tp / Math.max(1, cm.tp + cm.fn);
  var f1Score = (2 * precision * recall) / Math.max(1e-9, precision + recall);

  return {
    model: {
      trees: trees,
      featureImportance: featureImportance,
      config: { nTrees: nTrees, maxDepth: maxDepth, minSamplesSplit: minSamplesSplit, seed: seed },
    },
    metrics: {
      accuracy: accuracy,
      precision: precision,
      recall: recall,
      f1Score: f1Score,
      confusionMatrix: cm,
      featureImportance: featureImportance,
      trainSize: trainData.length,
      testSize: testData.length,
      jumlahPohon: nTrees,
      maxDepth: maxDepth,
      seed: seed,
    },
    predictions: predictions,
    probabilities: probabilities,
  };
}

// Expose ke global namespace
window.SPK.RF = {
  FITUR_LIST: FITUR_LIST,
  FITUR_LABEL: FITUR_LABEL,
  encodeFeature: encodeFeature,
  trainRandomForest: trainRandomForest,
  predictTree: predictTree,
};