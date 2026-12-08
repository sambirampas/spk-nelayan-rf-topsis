/* ========================================
   app.js — Logika aplikasi utama
   State management + localStorage + CSV Import/Export + RF Config + TOPSIS Export + PNG Chart Download (RF & TOPSIS) + Responsive Sidebar + Custom Pop-up Cards
   ======================================== */

"use strict";

// Ambil module dari namespace global
var Data = window.SPK.Data;
var RF = window.SPK.RF;
var TOPSIS = window.SPK.TOPSIS;

// Helper format (shortcut)
var formatRupiah = Data.formatRupiah;
var formatRupiahShort = Data.formatRupiahShort;
var formatNumber = Data.formatNumber;
var formatPercent = Data.formatPercent;
var formatDateID = Data.formatDateID;
var escapeHtml = Data.escapeHtml;

var STORAGE_KEY_DATA = "spk-nelayan-data-v1";

/* ===== STATE GLOBAL ===== */
var state = {
  view: "dashboard",
  nelayan: [],
  rfModel: null,
  rfMetrics: null,
  rfPredictions: new Map(),
  rfProbabilities: new Map(),
  topsisResults: [],
  topsisWeights: Object.assign({}, TOPSIS.DEFAULT_WEIGHTS),
  topsisQuota: 30,
  isTrainingRF: false,
  isRunningTOPSIS: false,
  config: { nTrees: 15, maxDepth: 5, seed: 42, trainRatio: 0.8 },
  // Data view state
  dataPage: 1,
  dataPageSize: 10,
  dataSearch: "",
  dataFilterKab: "all",
  dataFilterKategori: "all",
  dataFilterLabel: "all",
};

/* ===== LOCAL STORAGE HELPERS ===== */
function saveNelayanToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(state.nelayan));
  } catch (e) {
    console.warn("Gagal menyimpan ke localStorage:", e);
  }
}

function loadNelayanFromStorage() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY_DATA);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn("Gagal membaca localStorage:", e);
  }
  return null;
}

/* ===== SVG ICONS ===== */
function iconUsers(s) { s = s || 18; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'; }
function iconCheck(s) { s = s || 18; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>'; }
function iconTrend(s) { s = s || 18; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>'; }
function iconAnchor(s) { s = s || 18; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="3"/><line x1="12" y1="22" x2="12" y2="8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/></svg>'; }
function iconBrain(s) { s = s || 18; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a4 4 0 0 0-4 4c0 1.95.5 3 1.5 4.5L9 12c0 1-1 2-2 2-1.5 0-3 1-3 3v3h18v-3c0-2-1.5-3-3-3-1 0-2-1-2-2l-.5-1.5C13.5 9 14 7.95 14 6a4 4 0 0 0-2-4Z"/></svg>'; }
function iconTrophy(s) { s = s || 18; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>'; }
function iconReport(s) { s = s || 18; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/></svg>'; }
function iconWave(s) { s = s || 18; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6c.6.5 1.2 1 2.5 1C7 7 7 5 9.5 5c2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 12c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/><path d="M2 18c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 2.6 0 2.4 2 5 2 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/></svg>'; }
function iconPin(s) { s = s || 12; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>'; }
function iconPlay(s) { s = s || 16; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="6 3 20 12 6 21 6 3"/></svg>'; }
function iconSettings(s) { s = s || 18; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>'; }
function iconTarget(s) { s = s || 18; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>'; }
function iconList(s) { s = s || 18; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" x2="21" y1="6" y2="6"/><line x1="8" x2="21" y1="12" y2="12"/><line x1="8" x2="21" y1="18" y2="18"/><line x1="3" x2="3.01" y1="6" y2="6"/><line x1="3" x2="3.01" y1="12" y2="12"/><line x1="3" x2="3.01" y1="18" y2="18"/></svg>'; }
function iconSearch(s) { s = s || 16; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>'; }
function iconInfo(s) { s = s || 14; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>'; }
function iconTrash(s) { s = s || 26; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>'; }
function iconAlert(s) { s = s || 26; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>'; }

/* ===== NAV ITEMS ===== */
var NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", icon: iconUsers() },
  { key: "data", label: "Data Nelayan", icon: iconUsers() },
  { key: "klasifikasi", label: "Klasifikasi RF", icon: iconBrain() },
  { key: "ranking", label: "Perankingan TOPSIS", icon: iconTrophy() },
  { key: "laporan", label: "Laporan", icon: iconReport() },
];

/* ===== INIT ===== */
function init() {
  try {
    // Muat data dari localStorage; jika belum ada, generate dataset awal
    var savedData = loadNelayanFromStorage();
    if (savedData) {
      state.nelayan = savedData;
    } else {
      state.nelayan = Data.generateNelayanDataset(120, 42);
      saveNelayanToStorage();
    }

    // Load theme dari localStorage
    var savedTheme = "light";
    try { savedTheme = localStorage.getItem("spk-theme") || "light"; } catch (e) {}
    document.documentElement.setAttribute("data-theme", savedTheme);

    // Render nav items
    var navEl = document.getElementById("nav");
    var navHtml = "";
    for (var i = 0; i < NAV_ITEMS.length; i++) {
      var item = NAV_ITEMS[i];
      navHtml += '<button class="nav-item' + (item.key === "dashboard" ? " active" : "") + '" data-view="' + item.key + '">' + item.icon + '<span>' + item.label + '</span></button>';
    }
    navEl.innerHTML = navHtml;

    // Attach click handlers
    var navButtons = document.querySelectorAll(".nav-item");
    for (var i = 0; i < navButtons.length; i++) {
      navButtons[i].addEventListener("click", function () {
        setView(this.getAttribute("data-view"));
      });
    }

    var menuBtn = document.getElementById("menuToggle");
    if (menuBtn) menuBtn.addEventListener("click", toggleSidebar);

    var themeBtn = document.getElementById("themeToggle");
    if (themeBtn) themeBtn.addEventListener("click", toggleTheme);

    var modalBg = document.getElementById("modalBackdrop");
    if (modalBg) {
      modalBg.addEventListener("click", function (e) {
        if (e.target.id === "modalBackdrop") closeModal();
      });
    }

    // Tutup pop-up card dengan tombol Escape
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeModal();
    });

    // Rapikan state sidebar saat ukuran layar berubah
    window.addEventListener("resize", function () {
      var sidebar = document.getElementById("sidebar");
      var backdrop = document.getElementById("sidebarBackdrop");
      if (window.innerWidth > 900) {
        if (sidebar) sidebar.classList.remove("open");
        if (backdrop) backdrop.classList.remove("show");
      }
    });

    render();
  } catch (err) {
    console.error("Init error:", err);
    document.getElementById("content").innerHTML = '<div class="card"><div class="card-body" style="text-align:center;padding:40px;"><h3>⚠ Terjadi Error</h3><p style="color:var(--muted-fg);margin-top:8px;">' + escapeHtml(err.message) + '</p></div></div>';
  }
}

/* ===== NAVIGATION & MODAL HELPERS ===== */
function setView(view) {
  state.view = view;
  state.dataPage = 1;
  var navButtons = document.querySelectorAll(".nav-item");
  for (var i = 0; i < navButtons.length; i++) {
    navButtons[i].classList.toggle("active", navButtons[i].getAttribute("data-view") === view);
  }
  var titles = { dashboard: "Dashboard", data: "Data Nelayan", klasifikasi: "Klasifikasi Random Forest", ranking: "Perankingan TOPSIS", laporan: "Laporan Distribusi" };
  document.getElementById("viewTitle").textContent = titles[view];
  var sidebar = document.getElementById("sidebar");
  if (sidebar) sidebar.classList.remove("open");
  var backdrop = document.getElementById("sidebarBackdrop");
  if (backdrop) backdrop.classList.remove("show");
  render();
}

function toggleSidebar() {
  var sidebar = document.getElementById("sidebar");
  var backdrop = document.getElementById("sidebarBackdrop");
  if (!sidebar) return;
  if (window.innerWidth <= 900) {
    var isOpen = sidebar.classList.toggle("open");
    if (backdrop) backdrop.classList.toggle("show", isOpen);
  } else {
    sidebar.classList.toggle("collapsed");
  }
}

function toggleTheme() {
  var current = document.documentElement.getAttribute("data-theme");
  var next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  try { localStorage.setItem("spk-theme", next); } catch (e) {}
}

function openModal(htmlContent, isCompact) {
  var modalEl = document.getElementById("modal");
  var backdropEl = document.getElementById("modalBackdrop");
  modalEl.className = isCompact ? "modal modal-confirm" : "modal";
  modalEl.innerHTML = htmlContent;
  backdropEl.style.display = "flex";
  document.body.classList.add("modal-open");
}

function closeModal() {
  var backdropEl = document.getElementById("modalBackdrop");
  if (backdropEl) backdropEl.style.display = "none";
  document.body.classList.remove("modal-open");
}

function showToast(msg, type) {
  type = type || "info";
  var icons = { success: "✓", error: "✕", info: "ℹ" };
  var toast = document.createElement("div");
  toast.className = "toast " + type;
  toast.innerHTML = "<span style='font-weight:700;'>" + icons[type] + "</span> " + escapeHtml(msg);
  document.getElementById("toastContainer").appendChild(toast);
  setTimeout(function () {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(100%)";
    setTimeout(function () { toast.remove(); }, 200);
  }, 3000);
}

/* ===== EKSPOR GAMBAR PNG (CANVAS 2X) ===== */
function drawRoundRect(ctx, x, y, w, h, r) {
  var radius = Math.min(r, w / 2, h / 2);
  if (radius < 0) radius = 0;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function triggerCanvasDownload(canvas, filename) {
  var a = document.createElement("a");
  a.download = filename;
  a.href = canvas.toDataURL("image/png");
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function downloadConfusionMatrixPNG() {
  if (!state.rfMetrics) {
    showToast("Model RF belum dilatih", "error");
    return;
  }
  var m = state.rfMetrics;
  var cm = m.confusionMatrix;
  var cmTotal = cm.tp + cm.fp + cm.tn + cm.fn;

  var isDark = document.documentElement.getAttribute("data-theme") === "dark";
  var bgColor = isDark ? "#0d1f22" : "#ffffff";
  var borderColor = isDark ? "rgba(255,255,255,0.12)" : "#e2e8f0";
  var textColor = isDark ? "#f1f5f9" : "#0f172a";
  var mutedColor = isDark ? "#94a3b8" : "#64748b";
  var primaryColor = isDark ? "#2dd4bf" : "#0d7482";

  var scale = 2;
  var width = 1000;
  var height = 500;

  var canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  var ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  // Background & border
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.5;
  drawRoundRect(ctx, 12, 12, width - 24, height - 24, 12);
  ctx.stroke();

  // Header
  ctx.fillStyle = textColor;
  ctx.font = "bold 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("Confusion Matrix — Random Forest", 36, 50);

  ctx.fillStyle = mutedColor;
  ctx.font = "13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.fillText("Evaluasi pada test set (" + m.testSize + " data) • Train: " + m.trainSize + " data • Seed: " + m.seed, 36, 72);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(36, 86);
  ctx.lineTo(width - 36, 86);
  ctx.stroke();

  // Matrix layout (left side)
  var cellW = 175;
  var cellH = 148;
  var gap = 12;
  var startX = 165;
  var startY = 132;

  // Column headers
  ctx.fillStyle = mutedColor;
  ctx.font = "600 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Prediksi: Layak", startX + cellW / 2, startY - 14);
  ctx.fillText("Prediksi: Tidak Layak", startX + cellW + gap + cellW / 2, startY - 14);

  // Row axis labels
  ctx.fillStyle = textColor;
  ctx.font = "600 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("Aktual: Layak", startX - 18, startY + cellH / 2 + 5);
  ctx.fillText("Aktual: Tidak Layak", startX - 18, startY + cellH + gap + cellH / 2 + 5);

  var cells = [
    { x: startX, y: startY, val: cm.tp, label: "True Positive", color: "#059669" },
    { x: startX + cellW + gap, y: startY, val: cm.fn, label: "False Negative", color: "#dc4c3e" },
    { x: startX, y: startY + cellH + gap, val: cm.fp, label: "False Positive", color: "#c48b0c" },
    { x: startX + cellW + gap, y: startY + cellH + gap, val: cm.tn, label: "True Negative", color: "#0d7482" },
  ];

  for (var i = 0; i < cells.length; i++) {
    var c = cells[i];
    ctx.fillStyle = c.color;
    drawRoundRect(ctx, c.x, c.y, cellW, cellH, 10);
    ctx.fill();

    var cx = c.x + cellW / 2;
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 36px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillText(String(c.val), cx, c.y + cellH / 2 - 2);

    ctx.font = "600 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.fillText(c.label, cx, c.y + cellH / 2 + 24);

    var pctStr = (cmTotal > 0 ? (c.val / cmTotal * 100).toFixed(1) : "0.0") + "%";
    ctx.font = "12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    ctx.fillText(pctStr, cx, c.y + cellH / 2 + 44);
  }

  // Right side: Accuracy summary
  var rightCx = 760;
  var rightCy = startY + cellH;

  ctx.textAlign = "center";
  ctx.fillStyle = primaryColor;
  ctx.font = "bold 52px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.fillText(formatPercent(m.accuracy, 1), rightCx, rightCy - 18);

  ctx.fillStyle = mutedColor;
  ctx.font = "14px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.fillText("Akurasi Model", rightCx, rightCy + 10);

  // Target badge
  var isPass = m.accuracy >= 0.8;
  var badgeText = isPass ? "✓ Target ≥ 80% tercapai" : "✗ Target ≥ 80% belum tercapai";
  var badgeW = 210;
  var badgeH = 34;
  ctx.fillStyle = isPass ? (isDark ? "rgba(16,185,129,0.2)" : "#d1fae5") : (isDark ? "rgba(245,158,11,0.2)" : "#fef3c7");
  drawRoundRect(ctx, rightCx - badgeW / 2, rightCy + 28, badgeW, badgeH, 17);
  ctx.fill();

  ctx.fillStyle = isPass ? (isDark ? "#34d399" : "#047857") : (isDark ? "#fbbf24" : "#b45309");
  ctx.font = "600 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.fillText(badgeText, rightCx, rightCy + 50);

  // Sub metrics (Precision, Recall, F1)
  ctx.fillStyle = mutedColor;
  ctx.font = "12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.fillText(
    "Precision: " + formatPercent(m.precision, 1) + "  •  Recall: " + formatPercent(m.recall, 1) + "  •  F1: " + formatPercent(m.f1Score, 1),
    rightCx,
    rightCy + 92
  );

  // Footer
  ctx.fillStyle = mutedColor;
  ctx.font = "11px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("SPK Hybrid RF-TOPSIS • Bantuan Nelayan 3T NTT", width - 36, height - 26);

  triggerCanvasDownload(canvas, "confusion_matrix_rf.png");
  showToast("Gambar Confusion Matrix berhasil diunduh (PNG)!", "success");
}

function downloadFeatureImportancePNG() {
  if (!state.rfMetrics) {
    showToast("Model RF belum dilatih", "error");
    return;
  }
  var m = state.rfMetrics;
  var fi = m.featureImportance;
  var fiData = [];
  for (var i = 0; i < RF.FITUR_LIST.length; i++) {
    fiData.push({
      fitur: RF.FITUR_LABEL[RF.FITUR_LIST[i]],
      value: fi[RF.FITUR_LIST[i]] || 0
    });
  }
  fiData.sort(function (a, b) { return b.value - a.value; });
  var maxFi = 0;
  for (var i = 0; i < fiData.length; i++) if (fiData[i].value > maxFi) maxFi = fiData[i].value;

  var isDark = document.documentElement.getAttribute("data-theme") === "dark";
  var bgColor = isDark ? "#0d1f22" : "#ffffff";
  var borderColor = isDark ? "rgba(255,255,255,0.12)" : "#e2e8f0";
  var textColor = isDark ? "#f1f5f9" : "#0f172a";
  var mutedColor = isDark ? "#94a3b8" : "#64748b";
  var trackColor = isDark ? "#1a2f33" : "#f1f5f9";
  var fiColors = ["#0d7d8c", "#10b981", "#c4900a", "#dc4c3e", "#6366a8", "#20a4b8", "#34b37e", "#d97724"];

  var scale = 2;
  var width = 1000;
  var rowHeight = 42;
  var headerHeight = 96;
  var footerHeight = 56;
  var height = headerHeight + fiData.length * rowHeight + footerHeight;

  var canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  var ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  // Background & border
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.5;
  drawRoundRect(ctx, 12, 12, width - 24, height - 24, 12);
  ctx.stroke();

  // Header
  ctx.fillStyle = textColor;
  ctx.font = "bold 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("Feature Importance (Data-Driven Weights)", 36, 50);

  ctx.fillStyle = mutedColor;
  ctx.font = "13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.fillText("Kontribusi setiap fitur terhadap pengurangan Gini impurity • Pohon: " + m.jumlahPohon + " • Seed: " + m.seed, 36, 72);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(36, 86);
  ctx.lineTo(width - 36, 86);
  ctx.stroke();

  // Bars
  var labelWidth = 210;
  var valueWidth = 80;
  var barStartX = 36 + labelWidth + 16;
  var barMaxW = width - barStartX - valueWidth - 36;
  var barH = 24;

  for (var i = 0; i < fiData.length; i++) {
    var item = fiData[i];
    var y = headerHeight + 12 + i * rowHeight;

    ctx.fillStyle = mutedColor;
    ctx.font = "13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(item.fitur, 36 + labelWidth, y + 17);

    ctx.fillStyle = trackColor;
    drawRoundRect(ctx, barStartX, y, barMaxW, barH, 5);
    ctx.fill();

    var fillW = maxFi > 0 ? Math.max(4, (item.value / maxFi) * barMaxW) : 0;
    if (fillW > 0) {
      ctx.fillStyle = fiColors[i % fiColors.length];
      drawRoundRect(ctx, barStartX, y, fillW, barH, 5);
      ctx.fill();
    }

    ctx.fillStyle = textColor;
    ctx.font = "bold 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(formatPercent(item.value, 2), width - 36, y + 17);
  }

  // Footer
  ctx.fillStyle = mutedColor;
  ctx.font = "11px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("Bobot objektif (data-driven) hasil pelatihan model Random Forest", 36, height - 30);

  ctx.textAlign = "right";
  ctx.fillText("SPK Hybrid RF-TOPSIS • Bantuan Nelayan 3T NTT", width - 36, height - 30);

  triggerCanvasDownload(canvas, "feature_importance_rf.png");
  showToast("Grafik Feature Importance berhasil diunduh (PNG)!", "success");
}

function downloadWeightsChartPNG() {
  var weightsData = [];
  for (var i = 0; i < RF.FITUR_LIST.length; i++) {
    weightsData.push({
      label: RF.FITUR_LABEL[RF.FITUR_LIST[i]],
      value: state.topsisWeights[RF.FITUR_LIST[i]] || 0,
      isBenefit: TOPSIS.BENEFIT_CRITERIA.indexOf(RF.FITUR_LIST[i]) !== -1
    });
  }
  weightsData.sort(function (a, b) { return b.value - a.value; });
  var maxW = 0;
  for (var i = 0; i < weightsData.length; i++) if (weightsData[i].value > maxW) maxW = weightsData[i].value;

  var isDark = document.documentElement.getAttribute("data-theme") === "dark";
  var bgColor = isDark ? "#0d1f22" : "#ffffff";
  var borderColor = isDark ? "rgba(255,255,255,0.12)" : "#e2e8f0";
  var textColor = isDark ? "#f1f5f9" : "#0f172a";
  var mutedColor = isDark ? "#94a3b8" : "#64748b";
  var trackColor = isDark ? "#1a2f33" : "#f1f5f9";
  var benefitColor = "#10b981";
  var costColor = "#dc4c3e";

  var scale = 2;
  var width = 1000;
  var rowHeight = 42;
  var headerHeight = 96;
  var footerHeight = 56;
  var height = headerHeight + weightsData.length * rowHeight + footerHeight;

  var canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  var ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.5;
  drawRoundRect(ctx, 12, 12, width - 24, height - 24, 12);
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = "bold 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("Bobot Kriteria TOPSIS", 36, 50);

  ctx.fillStyle = mutedColor;
  ctx.font = "13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  var subtitle = state.rfMetrics
    ? "Bersumber dari Feature Importance Random Forest (data-driven) • Seed: " + state.rfMetrics.seed
    : "Bersumber dari default pakar (RF belum dilatih)";
  ctx.fillText(subtitle, 36, 72);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(36, 86);
  ctx.lineTo(width - 36, 86);
  ctx.stroke();

  var labelWidth = 210;
  var valueWidth = 80;
  var barStartX = 36 + labelWidth + 16;
  var barMaxW = width - barStartX - valueWidth - 36;
  var barH = 24;

  for (var i = 0; i < weightsData.length; i++) {
    var item = weightsData[i];
    var y = headerHeight + 12 + i * rowHeight;

    ctx.fillStyle = mutedColor;
    ctx.font = "13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(item.label, 36 + labelWidth, y + 17);

    ctx.fillStyle = trackColor;
    drawRoundRect(ctx, barStartX, y, barMaxW, barH, 5);
    ctx.fill();

    var fillW = maxW > 0 ? Math.max(4, (item.value / maxW) * barMaxW) : 0;
    if (fillW > 0) {
      ctx.fillStyle = item.isBenefit ? benefitColor : costColor;
      drawRoundRect(ctx, barStartX, y, fillW, barH, 5);
      ctx.fill();
    }

    ctx.fillStyle = textColor;
    ctx.font = "bold 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(formatPercent(item.value, 2), width - 36, y + 17);
  }

  var legendY = height - 34;
  ctx.fillStyle = benefitColor;
  drawRoundRect(ctx, 36, legendY - 10, 12, 12, 3);
  ctx.fill();
  ctx.fillStyle = textColor;
  ctx.font = "12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("Benefit", 54, legendY);

  ctx.fillStyle = costColor;
  drawRoundRect(ctx, 118, legendY - 10, 12, 12, 3);
  ctx.fill();
  ctx.fillStyle = textColor;
  ctx.fillText("Cost", 136, legendY);

  ctx.fillStyle = mutedColor;
  ctx.font = "11px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("SPK Hybrid RF-TOPSIS • Bantuan Nelayan 3T NTT", width - 36, legendY);

  triggerCanvasDownload(canvas, "bobot_kriteria_topsis.png");
  showToast("Grafik Bobot Kriteria TOPSIS berhasil diunduh (PNG)!", "success");
}

function downloadTop3PodiumPNG() {
  if (state.topsisResults.length === 0) {
    showToast("Belum ada data Top 3 untuk diunduh", "error");
    return;
  }
  var top3 = state.topsisResults.slice(0, 3);
  var isDark = document.documentElement.getAttribute("data-theme") === "dark";
  var bgColor = isDark ? "#0d1f22" : "#ffffff";
  var borderColor = isDark ? "rgba(255,255,255,0.12)" : "#e2e8f0";
  var textColor = isDark ? "#f1f5f9" : "#0f172a";
  var mutedColor = isDark ? "#94a3b8" : "#64748b";

  var scale = 2;
  var width = 1000;
  var height = 340;

  var canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  var ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.5;
  drawRoundRect(ctx, 12, 12, width - 24, height - 24, 12);
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = "bold 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("Top 3 Prioritas Tertinggi", 36, 52);

  ctx.fillStyle = mutedColor;
  ctx.font = "12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("SPK Hybrid RF-TOPSIS • Bantuan Nelayan 3T NTT", width - 36, 52);

  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(36, 68);
  ctx.lineTo(width - 36, 68);
  ctx.stroke();

  var cardGap = 18;
  var totalW = width - 72;
  var cardW = (totalW - cardGap * (top3.length - 1)) / top3.length;
  var cardH = 216;
  var cardY = 86;

  var palettes = [
    ["#f59e0b", "#d97706"],
    ["#94a3b8", "#64748b"],
    ["#ea7c3c", "#c25725"],
  ];
  var medals = ["👑", "🥈", "🥉"];

  for (var i = 0; i < top3.length; i++) {
    var r = top3[i];
    var cardX = 36 + i * (cardW + cardGap);

    var grad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
    grad.addColorStop(0, palettes[i][0]);
    grad.addColorStop(1, palettes[i][1]);

    ctx.fillStyle = grad;
    drawRoundRect(ctx, cardX, cardY, cardW, cardH, 12);
    ctx.fill();

    var cx = cardX + cardW / 2;
    ctx.textAlign = "center";

    ctx.font = "28px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(medals[i], cx, cardY + 50);

    ctx.font = "600 13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.fillText("Peringkat #" + r.rank, cx, cardY + 78);

    ctx.font = "bold 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(r.nama, cx, cardY + 106, cardW - 24);

    ctx.font = "13px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.fillText(r.kabupaten, cx, cardY + 128);

    ctx.font = "bold 28px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(r.ci.toFixed(3), cx, cardY + 174);

    ctx.font = "12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillText("Ci score", cx, cardY + 194);
  }

  triggerCanvasDownload(canvas, "top3_prioritas_topsis.png");
  showToast("Gambar Top 3 Prioritas Tertinggi berhasil diunduh (PNG)!", "success");
}

/* ===== EKSPOR & IMPOR CSV ===== */
var CSV_HEADERS = [
  "id", "nama", "nik", "jenisKelamin", "usia", "kabupaten", "kecamatan", "desa",
  "kategori3T", "pendapatanBulanan", "jumlahTangkapanBulan", "jenisKapal",
  "ukuranKapalGT", "jumlahTanggungan", "riwayatBantuan", "kepemilikanRumah",
  "kepemilikanAlat", "tahunData", "labelManual"
];

function csvEscape(val) {
  var str = String(val === undefined || val === null ? "" : val);
  if (str.indexOf(",") !== -1 || str.indexOf('"') !== -1 || str.indexOf("\n") !== -1) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

function downloadCSVFile(filename, lines) {
  var blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function exportCSV() {
  if (state.nelayan.length === 0) {
    showToast("Tidak ada data untuk diekspor", "error");
    return;
  }
  var lines = [CSV_HEADERS.join(",")];
  for (var i = 0; i < state.nelayan.length; i++) {
    var n = state.nelayan[i];
    var row = CSV_HEADERS.map(function (h) {
      if (h === "riwayatBantuan") return n[h] ? "true" : "false";
      return csvEscape(n[h]);
    });
    lines.push(row.join(","));
  }
  downloadCSVFile("data_nelayan_spk.csv", lines);
  showToast("Berhasil mengekspor " + state.nelayan.length + " data ke CSV", "success");
}

function exportTopsisCSV() {
  if (state.topsisResults.length === 0) {
    showToast("Belum ada hasil perankingan TOPSIS untuk diekspor", "error");
    return;
  }
  var headers = [
    "rank", "id", "nama", "kabupaten", "kategori3T",
    "pendapatanBulanan", "jumlahTangkapanBulan", "jumlahTanggungan",
    "probabilitasLayakRF", "diPlus", "diMinus", "ci", "statusRekomendasi"
  ];
  var lines = [headers.join(",")];
  for (var i = 0; i < state.topsisResults.length; i++) {
    var r = state.topsisResults[i];
    var statusRek = r.rank <= state.topsisQuota ? "Prioritas (Masuk Kuota)" : "Cadangan";
    var row = [
      r.rank,
      csvEscape(r.id),
      csvEscape(r.nama),
      csvEscape(r.kabupaten),
      csvEscape(r.kategori3T),
      r.pendapatanBulanan,
      r.jumlahTangkapanBulan,
      r.jumlahTanggungan,
      (r.probabilitasLayak !== undefined ? r.probabilitasLayak.toFixed(4) : "1.0000"),
      (r.diPlus !== undefined ? r.diPlus.toFixed(6) : "0.000000"),
      (r.diMinus !== undefined ? r.diMinus.toFixed(6) : "0.000000"),
      (r.ci !== undefined ? r.ci.toFixed(6) : "0.000000"),
      csvEscape(statusRek)
    ];
    lines.push(row.join(","));
  }
  downloadCSVFile("hasil_ranking_topsis.csv", lines);
  showToast("Berhasil mengekspor " + state.topsisResults.length + " hasil ranking TOPSIS ke CSV!", "success");
}

function triggerImportCSV() {
  var input = document.getElementById("csvFileInput");
  if (input) {
    input.value = "";
    input.click();
  }
}

function parseCSVLine(line, delimiter) {
  var result = [];
  var current = "";
  var inQuotes = false;
  for (var i = 0; i < line.length; i++) {
    var ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function handleImportCSV(e) {
  var file = e.target.files && e.target.files[0];
  if (!file) return;
  var reader = new FileReader();
  reader.onload = function (evt) {
    try {
      var text = (evt.target.result || "").replace(/^\uFEFF/, "");
      var rawLines = text.split(/\r?\n/).filter(function (l) { return l.trim().length > 0; });
      if (rawLines.length < 2) {
        showToast("File CSV kosong atau hanya berisi header", "error");
        return;
      }
      var headerLine = rawLines[0];
      var delimiter = (headerLine.split(";").length > headerLine.split(",").length) ? ";" : ",";
      var headers = parseCSVLine(headerLine, delimiter);
      var colIdx = {};
      for (var h = 0; h < headers.length; h++) colIdx[headers[h].toLowerCase()] = h;

      if (colIdx["nama"] === undefined) {
        showToast("Format CSV tidak sesuai: kolom 'nama' wajib ada. Gunakan hasil Ekspor CSV sebagai template.", "error");
        return;
      }

      var imported = [];
      for (var r = 1; r < rawLines.length; r++) {
        var cols = parseCSVLine(rawLines[r], delimiter);
        var getCol = function (key, fallback) {
          var idx = colIdx[key.toLowerCase()];
          return (idx !== undefined && cols[idx] !== undefined && cols[idx] !== "") ? cols[idx] : fallback;
        };
        var nama = getCol("nama", "");
        if (!nama) continue;

        var rbRaw = String(getCol("riwayatBantuan", "false")).toLowerCase();
        var riwayatBantuan = (rbRaw === "true" || rbRaw === "1" || rbRaw === "ya" || rbRaw === "pernah");

        imported.push({
          id: getCol("id", "NEL-" + String(imported.length + 1).padStart(4, "0")),
          nama: nama,
          nik: getCol("nik", ""),
          jenisKelamin: getCol("jenisKelamin", "Laki-laki"),
          usia: parseInt(getCol("usia", "30"), 10) || 30,
          kabupaten: getCol("kabupaten", "Kupang"),
          kecamatan: getCol("kecamatan", ""),
          desa: getCol("desa", ""),
          kategori3T: getCol("kategori3T", "Tertinggal"),
          pendapatanBulanan: parseInt(getCol("pendapatanBulanan", "0"), 10) || 0,
          jumlahTangkapanBulan: parseInt(getCol("jumlahTangkapanBulan", "0"), 10) || 0,
          jenisKapal: getCol("jenisKapal", "Perahu Kecil"),
          ukuranKapalGT: parseInt(getCol("ukuranKapalGT", "0"), 10) || 0,
          jumlahTanggungan: parseInt(getCol("jumlahTanggungan", "0"), 10) || 0,
          riwayatBantuan: riwayatBantuan,
          kepemilikanRumah: getCol("kepemilikanRumah", "Milik"),
          kepemilikanAlat: getCol("kepemilikanAlat", "Sedikit"),
          tahunData: parseInt(getCol("tahunData", "2026"), 10) || 2026,
          labelManual: getCol("labelManual", "Layak") === "Tidak Layak" ? "Tidak Layak" : "Layak",
        });
      }

      if (imported.length === 0) {
        showToast("Tidak ada baris data valid yang dapat diimpor", "error");
        return;
      }

      state.nelayan = imported;
      state.rfModel = null;
      state.rfMetrics = null;
      state.rfPredictions = new Map();
      state.rfProbabilities = new Map();
      state.topsisResults = [];
      state.dataPage = 1;
      saveNelayanToStorage();
      showToast("Berhasil mengimpor " + imported.length + " data nelayan & disimpan permanen!", "success");
      render();
    } catch (err) {
      console.error("Import CSV error:", err);
      showToast("Gagal membaca file CSV: " + err.message, "error");
    }
  };
  reader.readAsText(file);
}

// Expose functions to window (penting untuk onclick handlers)
window.setView = setView;
window.toggleSidebar = toggleSidebar;
window.toggleTheme = toggleTheme;
window.closeModal = closeModal;
window.showToast = showToast;
window.openDetailModal = openDetailModal;
window.openFormModal = openFormModal;
window.submitForm = submitForm;
window.deleteNelayan = deleteNelayan;
window.confirmDeleteNelayan = confirmDeleteNelayan;
window.resetData = resetData;
window.executeResetData = executeResetData;
window.exportCSV = exportCSV;
window.exportTopsisCSV = exportTopsisCSV;
window.downloadConfusionMatrixPNG = downloadConfusionMatrixPNG;
window.downloadFeatureImportancePNG = downloadFeatureImportancePNG;
window.downloadWeightsChartPNG = downloadWeightsChartPNG;
window.downloadTop3PodiumPNG = downloadTop3PodiumPNG;
window.triggerImportCSV = triggerImportCSV;
window.handleImportCSV = handleImportCSV;
window.trainRF = trainRF;
window.runTOPSISAction = runTOPSISAction;
window.onSearchChange = onSearchChange;
window.onFilterKab = onFilterKab;
window.onFilterKategori = onFilterKategori;
window.onFilterLabel = onFilterLabel;
window.clearFilters = clearFilters;
window.changePage = changePage;

/* ===== RENDER ===== */
function render() {
  var content = document.getElementById("content");
  var views = { dashboard: renderDashboard, data: renderData, klasifikasi: renderKlasifikasi, ranking: renderRanking, laporan: renderLaporan };
  try {
    content.innerHTML = views[state.view]();
  } catch (err) {
    console.error("Render error:", err);
    content.innerHTML = '<div class="card"><div class="card-body" style="text-align:center;padding:40px;"><h3>⚠ Error Render</h3><p style="color:var(--muted-fg);margin-top:8px;">' + escapeHtml(err.message) + '</p></div></div>';
  }
}

/* ===== STATS ===== */
function computeStats() {
  if (state.nelayan.length === 0) return { total: 0, layakManual: 0, avgPendapatan: 0, avgTangkapan: 0, byKabupaten: [], byKategori3T: [] };
  var layakManual = 0, sumP = 0, sumT = 0;
  for (var i = 0; i < state.nelayan.length; i++) {
    if (state.nelayan[i].labelManual === "Layak") layakManual++;
    sumP += state.nelayan[i].pendapatanBulanan;
    sumT += state.nelayan[i].jumlahTangkapanBulan;
  }
  var kabMap = {}, k3tMap = {};
  for (var i = 0; i < state.nelayan.length; i++) {
    kabMap[state.nelayan[i].kabupaten] = (kabMap[state.nelayan[i].kabupaten] || 0) + 1;
    k3tMap[state.nelayan[i].kategori3T] = (k3tMap[state.nelayan[i].kategori3T] || 0) + 1;
  }
  var byKabupaten = [];
  for (var k in kabMap) byKabupaten.push({ nama: k, total: kabMap[k] });
  byKabupaten.sort(function (a, b) { return b.total - a.total; });
  var byKategori3T = [];
  for (var k in k3tMap) byKategori3T.push({ name: k, value: k3tMap[k] });
  return { total: state.nelayan.length, layakManual: layakManual, avgPendapatan: sumP / state.nelayan.length, avgTangkapan: sumT / state.nelayan.length, byKabupaten: byKabupaten, byKategori3T: byKategori3T };
}

/* ===== DASHBOARD ===== */
function renderDashboard() {
  var stats = computeStats();
  var colors = ["oklch(0.55 0.14 195)", "oklch(0.65 0.16 165)", "oklch(0.7 0.18 95)", "oklch(0.6 0.18 30)"];
  var statCards = [
    { label: "Total Nelayan", value: formatNumber(stats.total), icon: iconUsers(), color: "var(--primary)", desc: "Data terdaftar di DKP & BPS" },
    { label: "Layak (Manual)", value: formatNumber(stats.layakManual), icon: iconCheck(), color: "var(--success)", desc: formatPercent(stats.total > 0 ? stats.layakManual / stats.total : 0) + " dari total" },
    { label: "Rata-rata Pendapatan", value: formatRupiahShort(stats.avgPendapatan), icon: iconTrend(), color: "var(--warning)", desc: "Per bulan" },
    { label: "Rata-rata Tangkapan", value: formatNumber(stats.avgTangkapan) + " kg", icon: iconAnchor(), color: "var(--primary)", desc: "Per bulan" },
  ];

  var maxKab = 1;
  for (var i = 0; i < stats.byKabupaten.length; i++) if (stats.byKabupaten[i].total > maxKab) maxKab = stats.byKabupaten[i].total;
  var kabBars = "";
  for (var i = 0; i < stats.byKabupaten.length; i++) {
    var k = stats.byKabupaten[i];
    kabBars += '<div class="bar-row" title="' + escapeHtml(k.nama) + ': ' + k.total + ' nelayan"><div class="bar-label">' + k.nama + '</div><div class="bar-track"><div class="bar-fill" style="width:' + (k.total / maxKab) * 100 + '%;background:' + colors[i % colors.length] + '"></div></div><div class="bar-value">' + k.total + '</div></div>';
  }

  var pieColors = ["oklch(0.65 0.16 165)", "oklch(0.55 0.14 195)", "oklch(0.7 0.18 95)"];
  var pieGradient = "", cumulative = 0, total = 0;
  for (var i = 0; i < stats.byKategori3T.length; i++) total += stats.byKategori3T[i].value;
  for (var i = 0; i < stats.byKategori3T.length; i++) {
    var pct = total > 0 ? (stats.byKategori3T[i].value / total) * 100 : 0;
    pieGradient += pieColors[i % pieColors.length] + " " + cumulative + "% " + (cumulative + pct) + "%, ";
    cumulative += pct;
  }
  pieGradient = pieGradient ? pieGradient.slice(0, -2) : "var(--muted) 0% 100%";
  var pieLegend = "";
  for (var i = 0; i < stats.byKategori3T.length; i++) {
    var pct3t = total > 0 ? ((stats.byKategori3T[i].value / total) * 100).toFixed(1) : "0.0";
    pieLegend += '<div class="legend-item" title="' + stats.byKategori3T[i].name + ': ' + stats.byKategori3T[i].value + ' nelayan (' + pct3t + '%)"><span class="legend-color" style="background:' + pieColors[i % pieColors.length] + '"></span><span>' + stats.byKategori3T[i].name + ': ' + stats.byKategori3T[i].value + ' nelayan</span></div>';
  }

  var top10Card = "";
  if (state.topsisResults.length > 0) {
    var top10 = state.topsisResults.slice(0, 10);
    var maxCi = top10[0].ci || 1;
    var top10Html = "";
    for (var i = 0; i < top10.length; i++) {
      var r = top10[i];
      top10Html += '<div style="display:flex;align-items:center;gap:12px;padding:8px;border-radius:8px;margin-bottom:4px;border:1px solid var(--border);" title="Rank #' + r.rank + ': ' + escapeHtml(r.nama) + ' — Ci=' + r.ci.toFixed(3) + '"><div style="width:32px;height:32px;border-radius:50%;background:' + (r.rank <= 3 ? "var(--primary)" : "var(--muted)") + ';color:' + (r.rank <= 3 ? "var(--primary-fg)" : "var(--muted-fg)") + ';display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0;">' + r.rank + '</div><div style="flex:1;min-width:0;"><div style="font-size:13px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escapeHtml(r.nama) + '</div><div style="font-size:11px;color:var(--muted-fg);">' + r.kabupaten + " • " + r.kategori3T + '</div></div><div style="text-align:right;flex-shrink:0;"><div style="font-size:13px;font-weight:600;color:var(--primary);">Ci = ' + r.ci.toFixed(3) + '</div><div style="width:80px;height:6px;background:var(--muted);border-radius:3px;margin-top:4px;overflow:hidden;"><div style="height:100%;width:' + (r.ci / maxCi) * 100 + '%;background:var(--primary);"></div></div></div></div>';
    }
    top10Card = '<div class="card"><div class="card-header"><div class="card-title">' + iconTrophy() + ' Top 10 Prioritas Penerima Bantuan</div><div class="card-desc">Berdasarkan skor Ci (Closeness Coefficient)</div></div><div class="card-body" style="padding:12px;">' + top10Html + '</div></div>';
  }

  var rfCard = "";
  if (state.rfMetrics) {
    var m = state.rfMetrics;
    var testPct = Math.round((1 - state.config.trainRatio) * 100);
    rfCard = '<div class="card"><div class="card-header"><div class="card-title">' + iconBrain() + ' Performa Model Random Forest</div><div class="card-desc">Evaluasi pada test set (' + testPct + '% dari data • Seed: ' + m.seed + ')</div></div><div class="card-body"><div class="stats-grid" style="margin-bottom:12px;">' + metricBox("Accuracy", m.accuracy, "var(--success)", m.accuracy >= 0.8) + metricBox("Precision", m.precision, "var(--primary)") + metricBox("Recall", m.recall, "var(--warning)") + metricBox("F1-Score", m.f1Score, "var(--danger)") + '</div></div></div>';
  }

  var html = '<div class="hero"><span class="hero-badge">' + iconPin() + ' Wilayah 3T • Nusa Tenggara Timur</span><h2>Sistem Pendukung Keputusan Hybrid<br>Distribusi Bantuan Nelayan</h2><p>Pendekatan dua tahap: <strong>Random Forest</strong> untuk klasifikasi kelayakan penerima, dilanjutkan <strong>TOPSIS</strong> untuk perankingan prioritas berdasarkan bobot data-driven.</p></div>';
  html += '<div class="stats-grid">';
  for (var i = 0; i < statCards.length; i++) {
    var c = statCards[i];
    html += '<div class="stat-card"><div style="display:flex;justify-content:space-between;align-items:flex-start;"><div style="min-width:0;"><div class="stat-label">' + c.label + '</div><div class="stat-value" style="color:' + c.color + '">' + c.value + '</div><div class="stat-desc">' + c.desc + '</div></div><div style="color:' + c.color + ';flex-shrink:0;">' + c.icon + '</div></div></div>';
  }
  html += '</div>';
  html += '<div class="card"><div class="card-header"><div class="card-title">' + iconWave() + ' Status Pipeline Hybrid RF-TOPSIS</div><div class="card-desc">Tahapan analisis berdasarkan diagram alir penelitian</div></div><div class="card-body"><div class="pipeline-grid">' + pipelineStep(1, "Klasifikasi Random Forest", state.rfMetrics ? "done" : "pending", state.rfMetrics ? formatPercent(state.rfMetrics.accuracy, 1) + " akurasi" : "Belum dilatih") + pipelineStep(2, "Perankingan TOPSIS", state.topsisResults.length > 0 ? "done" : "pending", state.topsisResults.length > 0 ? state.topsisResults.length + " nelayan di-rank" : "Belum dihitung") + pipelineStep(3, "Laporan Distribusi", state.topsisResults.length > 0 ? "done" : "pending", state.topsisResults.length > 0 ? "Siap dicetak" : "Menunggu TOPSIS") + '</div></div></div>';
  html += '<div class="grid-2"><div class="card"><div class="card-header"><div class="card-title">Distribusi Nelayan per Kabupaten</div><div class="card-desc">Sebaran pesisir 3T NTT</div></div><div class="card-body"><div class="chart-bar-horizontal">' + kabBars + '</div></div></div>';
  html += '<div class="card"><div class="card-header"><div class="card-title">Kategori Wilayah 3T</div><div class="card-desc">Terdepan • Terluar • Tertinggal</div></div><div class="card-body"><div class="pie-container"><div class="pie" style="background:conic-gradient(' + pieGradient + ');"></div><div class="pie-legend">' + pieLegend + '</div></div></div></div></div>';
  html += rfCard + top10Card;
  html += '<div class="card" style="border-style:dashed;"><div class="card-body"><h3 style="font-size:14px;font-weight:600;margin-bottom:12px;display:flex;align-items:center;gap:8px;color:var(--primary);">' + iconWave() + ' Tentang Prototipe Ini</h3><div class="grid-2" style="font-size:12px;color:var(--muted-fg);"><div><p style="font-weight:600;color:var(--fg);margin-bottom:4px;">Tahap 1: Klasifikasi (RF)</p><p>Algoritma Random Forest mengklasifikasikan nelayan ke <strong>Layak</strong> atau <strong>Tidak Layak</strong> berdasarkan 8 fitur tabular: pendapatan, tangkapan, ukuran kapal, tanggungan, kategori 3T, riwayat bantuan, kepemilikan rumah, dan kepemilikan alat tangkap.</p></div><div><p style="font-weight:600;color:var(--fg);margin-bottom:4px;">Tahap 2: Perankingan (TOPSIS)</p><p>Nelayan yang lolos klasifikasi di-rank menggunakan metode TOPSIS. Bobot kriteria berasal dari <strong>Feature Importance</strong> model RF (data-driven), sehingga objektif dan tidak bergantung penilaian subjektif pakar.</p></div></div><p style="margin-top:16px;font-size:10px;color:var(--muted-fg);font-style:italic;">Data nelayan tersimpan otomatis di browser (localStorage) dan mendukung impor/ekspor CSV untuk data lapangan DKP & BPS.</p></div></div>';
  return html;
}

function pipelineStep(step, title, status, value) {
  var icon = step === 1 ? iconBrain() : (step === 2 ? iconTrophy() : iconReport());
  var target = step === 1 ? "klasifikasi" : (step === 2 ? "ranking" : "laporan");
  var badgeClass = status === "done" ? "badge-success" : "";
  var label = status === "done" ? "Selesai" : "Tahap " + step;
  return '<div class="pipeline-step ' + status + '" onclick="setView(\'' + target + '\')"><div class="pipeline-step-header"><div class="pipeline-icon">' + icon + '</div><span class="badge ' + badgeClass + '">' + label + '</span></div><div class="pipeline-title">' + title + '</div><div class="pipeline-value">' + value + '</div></div>';
}

function metricBox(label, value, color, hasTarget) {
  var targetHtml = hasTarget !== undefined ? '<div class="metric-target">Target: ≥ 80% ' + (value >= 0.8 ? "✓" : "✗") + '</div>' : "";
  return '<div class="metric-box"><div class="metric-label">' + label + '</div><div class="metric-value" style="color:' + color + '">' + formatPercent(value, 1) + '</div><div class="metric-progress"><div class="metric-progress-fill" style="width:' + value * 100 + '%;background:' + color + ';"></div></div>' + targetHtml + '</div>';
}

/* ===== DATA NELAYAN ===== */
function filterNelayan() {
  var result = [];
  for (var i = 0; i < state.nelayan.length; i++) {
    var n = state.nelayan[i];
    var matchSearch = !state.dataSearch || n.nama.toLowerCase().indexOf(state.dataSearch.toLowerCase()) !== -1 || n.id.toLowerCase().indexOf(state.dataSearch.toLowerCase()) !== -1 || n.kecamatan.toLowerCase().indexOf(state.dataSearch.toLowerCase()) !== -1;
    var matchKab = state.dataFilterKab === "all" || n.kabupaten === state.dataFilterKab;
    var matchKategori = state.dataFilterKategori === "all" || n.kategori3T === state.dataFilterKategori;
    var matchLabel = state.dataFilterLabel === "all" || n.labelManual === state.dataFilterLabel;
    if (matchSearch && matchKab && matchKategori && matchLabel) result.push(n);
  }
  return result;
}
function onSearchChange(val) { state.dataSearch = val; state.dataPage = 1; render(); }
function onFilterKab(val) { state.dataFilterKab = val; state.dataPage = 1; render(); }
function onFilterKategori(val) { state.dataFilterKategori = val; state.dataPage = 1; render(); }
function onFilterLabel(val) { state.dataFilterLabel = val; state.dataPage = 1; render(); }
function clearFilters() { state.dataSearch = ""; state.dataFilterKab = "all"; state.dataFilterKategori = "all"; state.dataFilterLabel = "all"; state.dataPage = 1; render(); }
function changePage(delta) { state.dataPage += delta; render(); }

function renderData() {
  var filtered = filterNelayan();
  var totalPages = Math.max(1, Math.ceil(filtered.length / state.dataPageSize));
  var currentPage = Math.min(state.dataPage, totalPages);
  var pageData = filtered.slice((currentPage - 1) * state.dataPageSize, currentPage * state.dataPageSize);
  var kabSet = {};
  for (var i = 0; i < state.nelayan.length; i++) kabSet[state.nelayan[i].kabupaten] = true;
  var kabupatenList = Object.keys(kabSet).sort();

  var html = '<div class="page-header"><div><div class="page-title">' + iconUsers() + ' Data Nelayan</div><div class="page-subtitle">' + formatNumber(filtered.length) + ' dari ' + formatNumber(state.nelayan.length) + ' nelayan • Tersimpan otomatis</div></div><div style="display:flex;gap:8px;flex-wrap:wrap;"><input type="file" id="csvFileInput" accept=".csv" style="display:none;" onchange="handleImportCSV(event)"><button class="btn" onclick="exportCSV()" title="Unduh data sebagai CSV / Template Excel">⬇ Ekspor CSV</button><button class="btn" onclick="triggerImportCSV()" title="Impor data survei dari file CSV">⬆ Impor CSV</button><button class="btn" onclick="resetData()">Reset Dataset</button><button class="btn btn-primary" onclick="openFormModal()">+ Tambah Nelayan</button></div></div>';
  html += '<div class="card"><div class="card-body" style="padding:12px;"><div class="toolbar"><div class="search-wrapper">' + iconSearch() + '<input type="text" class="form-control" placeholder="Cari nama, ID, atau kecamatan..." value="' + escapeHtml(state.dataSearch) + '" oninput="onSearchChange(this.value)"></div>';
  html += '<select class="filter-select" onchange="onFilterKab(this.value)"><option value="all">Semua Kabupaten</option>';
  for (var i = 0; i < kabupatenList.length; i++) html += '<option value="' + kabupatenList[i] + '"' + (state.dataFilterKab === kabupatenList[i] ? " selected" : "") + '>' + kabupatenList[i] + '</option>';
  html += '</select>';
  html += '<select class="filter-select" onchange="onFilterKategori(this.value)"><option value="all">Semua 3T</option><option value="Terdepan"' + (state.dataFilterKategori === "Terdepan" ? " selected" : "") + '>Terdepan</option><option value="Terluar"' + (state.dataFilterKategori === "Terluar" ? " selected" : "") + '>Terluar</option><option value="Tertinggal"' + (state.dataFilterKategori === "Tertinggal" ? " selected" : "") + '>Tertinggal</option></select>';
  html += '<select class="filter-select" onchange="onFilterLabel(this.value)"><option value="all">Semua Status</option><option value="Layak"' + (state.dataFilterLabel === "Layak" ? " selected" : "") + '>Layak (Manual)</option><option value="Tidak Layak"' + (state.dataFilterLabel === "Tidak Layak" ? " selected" : "") + '>Tidak Layak (Manual)</option></select>';
  if (state.dataSearch || state.dataFilterKab !== "all" || state.dataFilterKategori !== "all" || state.dataFilterLabel !== "all") html += '<button class="btn btn-sm" onclick="clearFilters()">Reset</button>';
  html += '</div></div></div>';

  html += '<div class="card"><div class="table-wrapper"><table><thead><tr><th>ID</th><th>Nama</th><th class="hide-mobile">Kabupaten</th><th class="hide-mobile">3T</th><th class="text-right hide-mobile">Pendapatan</th><th class="text-right hide-mobile">Tangkapan</th><th>Status</th><th class="text-right">Aksi</th></tr></thead><tbody>';
  if (pageData.length === 0) {
    html += '<tr><td colspan="8" style="text-align:center;padding:32px;color:var(--muted-fg);">Tidak ada data yang cocok</td></tr>';
  } else {
    for (var i = 0; i < pageData.length; i++) {
      var n = pageData[i];
      html += '<tr style="cursor:pointer;" onclick="openDetailModal(\'' + n.id + '\')"><td class="font-mono">' + n.id + '</td><td><div style="font-weight:500;">' + escapeHtml(n.nama) + '</div><div style="font-size:10px;color:var(--muted-fg);">' + n.usia + ' th • ' + n.jenisKelamin + '</div></td><td class="hide-mobile">' + n.kabupaten + '</td><td class="hide-mobile"><span class="badge">' + n.kategori3T + '</span></td><td class="text-right hide-mobile">' + formatRupiahShort(n.pendapatanBulanan) + '</td><td class="text-right hide-mobile">' + formatNumber(n.jumlahTangkapanBulan) + ' kg</td><td><span class="badge ' + (n.labelManual === "Layak" ? "badge-success" : "") + '">' + n.labelManual + '</span></td><td class="text-right" onclick="event.stopPropagation()"><button class="btn btn-sm" onclick="openFormModal(\'' + n.id + '\')" title="Edit">✎</button> <button class="btn btn-sm btn-danger" onclick="deleteNelayan(\'' + n.id + '\')" title="Hapus">🗑</button></td></tr>';
    }
  }
  html += '</tbody></table></div></div>';
  html += '<div class="pagination"><div class="pagination-info">Hal. ' + currentPage + ' / ' + totalPages + ' • ' + formatNumber(filtered.length) + ' data</div><div style="display:flex;gap:8px;"><button class="btn btn-sm" ' + (currentPage === 1 ? "disabled" : "") + ' onclick="changePage(-1)">Sebelumnya</button><button class="btn btn-sm" ' + (currentPage === totalPages ? "disabled" : "") + ' onclick="changePage(1)">Berikutnya</button></div></div>';
  return html;
}

function openDetailModal(id) {
  var n = null;
  for (var i = 0; i < state.nelayan.length; i++) if (state.nelayan[i].id === id) { n = state.nelayan[i]; break; }
  if (!n) return;
  var rows = [["NIK", n.nik], ["Usia", n.usia + " th"], ["Jenis Kelamin", n.jenisKelamin], ["Kabupaten", n.kabupaten], ["Kecamatan", n.kecamatan], ["Desa", n.desa], ["Kategori 3T", n.kategori3T], ["Jenis Kapal", n.jenisKapal], ["Ukuran Kapal", n.ukuranKapalGT + " GT"], ["Tanggungan", n.jumlahTanggungan + " org"], ["Pendapatan", formatRupiah(n.pendapatanBulanan)], ["Tangkapan", formatNumber(n.jumlahTangkapanBulan) + " kg/bln"], ["Riwayat Bantuan", n.riwayatBantuan ? "Pernah" : "Belum"], ["Kepemilikan Rumah", n.kepemilikanRumah], ["Kepemilikan Alat", n.kepemilikanAlat], ["Tahun Data", n.tahunData]];
  var rowsHtml = "";
  for (var i = 0; i < rows.length; i++) rowsHtml += '<div style="padding:8px;border:1px solid var(--border);border-radius:6px;"><div style="font-size:10px;color:var(--muted-fg);">' + rows[i][0] + '</div><div style="font-size:13px;font-weight:500;margin-top:2px;word-break:break-word;">' + rows[i][1] + '</div></div>';
  var html = '<div class="modal-header"><h3 class="modal-title">Detail Nelayan</h3><button class="modal-close" onclick="closeModal()" aria-label="Tutup">✕</button></div><div class="modal-body"><div style="display:flex;align-items:center;gap:12px;margin-bottom:16px;"><div style="width:48px;height:48px;border-radius:50%;background:var(--primary);color:var(--primary-fg);display:flex;align-items:center;justify-content:center;font-weight:700;font-size:18px;">' + n.nama.charAt(0) + '</div><div><h4 style="font-size:16px;font-weight:600;">' + escapeHtml(n.nama) + '</h4><p style="font-size:11px;color:var(--muted-fg);font-family:monospace;">' + n.id + '</p></div></div><div style="text-align:center;margin-bottom:16px;"><span class="badge ' + (n.labelManual === "Layak" ? "badge-success" : "") + '" style="padding:6px 16px;font-size:13px;">Status Manual DKP: ' + n.labelManual + '</span></div><div class="form-grid">' + rowsHtml + '</div></div><div class="modal-footer"><button class="btn" onclick="closeModal()">Tutup</button><button class="btn btn-primary" onclick="openFormModal(\'' + n.id + '\')">Edit Data</button></div>';
  openModal(html, false);
}

function openFormModal(id) {
  var isEdit = !!id;
  var n = null;
  if (isEdit) { for (var i = 0; i < state.nelayan.length; i++) if (state.nelayan[i].id === id) { n = state.nelayan[i]; break; } }
  if (!n) n = { nama: "", nik: "", jenisKelamin: "Laki-laki", usia: 30, kabupaten: "Kupang", kecamatan: "", desa: "", pendapatanBulanan: 800000, jumlahTangkapanBulan: 30, jenisKapal: "Perahu Kecil", ukuranKapalGT: 1, jumlahTanggungan: 4, kategori3T: "Terluar", riwayatBantuan: false, kepemilikanRumah: "Milik", kepemilikanAlat: "Sedikit", tahunData: 2026, labelManual: "Layak" };
  var KABUPATEN = ["Kupang", "Rote Ndao", "Sabu Raijua", "Alor", "Lembata", "Flores Timur", "Sikka", "Ende", "Manggarai Barat", "Sumba Timur"];
  var KAPAL = ["Tanpa Kapal", "Perahu Kecil", "Kapal Motor Kecil", "Kapal Motor Sedang"];
  var RUMAH = ["Milik", "Sewa", "Menumpang"];
  var ALAT = ["Tidak Punya", "Sedikit", "Lengkap"];
  var options = { kabupaten: "", jenisKapal: "", kepemilikanRumah: "", kepemilikanAlat: "" };
  for (var i = 0; i < KABUPATEN.length; i++) options.kabupaten += '<option ' + (n.kabupaten === KABUPATEN[i] ? "selected" : "") + '>' + KABUPATEN[i] + '</option>';
  for (var i = 0; i < KAPAL.length; i++) options.jenisKapal += '<option ' + (n.jenisKapal === KAPAL[i] ? "selected" : "") + '>' + KAPAL[i] + '</option>';
  for (var i = 0; i < RUMAH.length; i++) options.kepemilikanRumah += '<option ' + (n.kepemilikanRumah === RUMAH[i] ? "selected" : "") + '>' + RUMAH[i] + '</option>';
  for (var i = 0; i < ALAT.length; i++) options.kepemilikanAlat += '<option ' + (n.kepemilikanAlat === ALAT[i] ? "selected" : "") + '>' + ALAT[i] + '</option>';
  var subtitle = isEdit ? '<div style="font-size:11px;color:var(--muted-fg);margin-top:2px;">' + escapeHtml(n.nama) + ' • ' + n.id + '</div>' : '<div style="font-size:11px;color:var(--muted-fg);margin-top:2px;">Lengkapi data nelayan wilayah 3T NTT</div>';
  var html = '<div class="modal-header"><div><h3 class="modal-title">' + (isEdit ? "Edit Data Nelayan" : "Tambah Data Nelayan") + '</h3>' + subtitle + '</div><button class="modal-close" onclick="closeModal()" aria-label="Tutup">✕</button></div>'
    + '<form id="nelayanForm" onsubmit="submitForm(event, ' + (id ? "'" + id + "'" : "") + ')" style="display:flex;flex-direction:column;min-height:0;flex:1;">'
    + '<div class="modal-body"><div class="form-grid">'
    + '<div class="form-field"><label class="form-label">Nama Lengkap <span class="required">*</span></label><input type="text" class="form-control" name="nama" value="' + escapeHtml(n.nama) + '" required placeholder="cth. Yohanes Bala"></div>'
    + '<div class="form-field"><label class="form-label">NIK</label><input type="text" class="form-control" name="nik" value="' + escapeHtml(n.nik) + '" placeholder="53..."></div>'
    + '<div class="form-field"><label class="form-label">Jenis Kelamin</label><select class="form-control" name="jenisKelamin"><option ' + (n.jenisKelamin === "Laki-laki" ? "selected" : "") + '>Laki-laki</option><option ' + (n.jenisKelamin === "Perempuan" ? "selected" : "") + '>Perempuan</option></select></div>'
    + '<div class="form-field"><label class="form-label">Usia</label><input type="number" class="form-control" name="usia" value="' + n.usia + '"></div>'
    + '<div class="form-field"><label class="form-label">Kabupaten</label><select class="form-control" name="kabupaten">' + options.kabupaten + '</select></div>'
    + '<div class="form-field"><label class="form-label">Kecamatan</label><input type="text" class="form-control" name="kecamatan" value="' + escapeHtml(n.kecamatan) + '"></div>'
    + '<div class="form-field"><label class="form-label">Desa</label><input type="text" class="form-control" name="desa" value="' + escapeHtml(n.desa) + '"></div>'
    + '<div class="form-field"><label class="form-label">Kategori 3T</label><select class="form-control" name="kategori3T"><option ' + (n.kategori3T === "Terdepan" ? "selected" : "") + '>Terdepan</option><option ' + (n.kategori3T === "Terluar" ? "selected" : "") + '>Terluar</option><option ' + (n.kategori3T === "Tertinggal" ? "selected" : "") + '>Tertinggal</option></select></div>'
    + '<div class="form-field"><label class="form-label">Pendapatan Bulanan (Rp)</label><input type="number" class="form-control" name="pendapatanBulanan" value="' + n.pendapatanBulanan + '" step="50000"></div>'
    + '<div class="form-field"><label class="form-label">Jumlah Tangkapan (kg/bln)</label><input type="number" class="form-control" name="jumlahTangkapanBulan" value="' + n.jumlahTangkapanBulan + '"></div>'
    + '<div class="form-field"><label class="form-label">Jenis Kapal</label><select class="form-control" name="jenisKapal">' + options.jenisKapal + '</select></div>'
    + '<div class="form-field"><label class="form-label">Ukuran Kapal (GT)</label><input type="number" class="form-control" name="ukuranKapalGT" value="' + n.ukuranKapalGT + '"></div>'
    + '<div class="form-field"><label class="form-label">Jumlah Tanggungan</label><input type="number" class="form-control" name="jumlahTanggungan" value="' + n.jumlahTanggungan + '"></div>'
    + '<div class="form-field"><label class="form-label">Kepemilikan Rumah</label><select class="form-control" name="kepemilikanRumah">' + options.kepemilikanRumah + '</select></div>'
    + '<div class="form-field"><label class="form-label">Kepemilikan Alat</label><select class="form-control" name="kepemilikanAlat">' + options.kepemilikanAlat + '</select></div>'
    + '<div class="form-field"><label class="form-label">Riwayat Bantuan</label><select class="form-control" name="riwayatBantuan"><option value="false" ' + (!n.riwayatBantuan ? "selected" : "") + '>Belum pernah</option><option value="true" ' + (n.riwayatBantuan ? "selected" : "") + '>Pernah menerima</option></select></div>'
    + '<div class="form-field"><label class="form-label">Label Manual (DKP)</label><select class="form-control" name="labelManual"><option ' + (n.labelManual === "Layak" ? "selected" : "") + '>Layak</option><option ' + (n.labelManual === "Tidak Layak" ? "selected" : "") + '>Tidak Layak</option></select></div>'
    + '</div></div>'
    + '<div class="modal-footer"><button type="button" class="btn" onclick="closeModal()">Batal</button><button type="submit" class="btn btn-primary">' + (isEdit ? "Simpan Perubahan" : "Tambah Data") + '</button></div>'
    + '</form>';
  openModal(html, false);
}

function submitForm(e, id) {
  e.preventDefault();
  var fd = new FormData(e.target);
  var data = { nama: (fd.get("nama") || "").trim(), nik: fd.get("nik") || "", jenisKelamin: fd.get("jenisKelamin"), usia: parseInt(fd.get("usia")) || 30, kabupaten: fd.get("kabupaten"), kecamatan: fd.get("kecamatan") || "", desa: fd.get("desa") || "", pendapatanBulanan: parseInt(fd.get("pendapatanBulanan")) || 0, jumlahTangkapanBulan: parseInt(fd.get("jumlahTangkapanBulan")) || 0, jenisKapal: fd.get("jenisKapal"), ukuranKapalGT: parseInt(fd.get("ukuranKapalGT")) || 0, jumlahTanggungan: parseInt(fd.get("jumlahTanggungan")) || 0, kategori3T: fd.get("kategori3T"), riwayatBantuan: fd.get("riwayatBantuan") === "true", kepemilikanRumah: fd.get("kepemilikanRumah"), kepemilikanAlat: fd.get("kepemilikanAlat"), tahunData: 2026, labelManual: fd.get("labelManual") };
  if (!data.nama) { showToast("Nama wajib diisi", "error"); return; }
  if (id) {
    for (var i = 0; i < state.nelayan.length; i++) { if (state.nelayan[i].id === id) { state.nelayan[i] = Object.assign({ id: id }, data); break; } }
    showToast("Data " + data.nama + " diperbarui & disimpan", "success");
  } else {
    var newId = "NEL-" + String(state.nelayan.length + 1).padStart(4, "0");
    state.nelayan.push(Object.assign({ id: newId }, data));
    showToast(data.nama + " ditambahkan & disimpan", "success");
  }
  saveNelayanToStorage();
  closeModal();
  render();
}

function deleteNelayan(id) {
  var target = null;
  for (var i = 0; i < state.nelayan.length; i++) {
    if (state.nelayan[i].id === id) { target = state.nelayan[i]; break; }
  }
  if (!target) return;

  var html = '<div class="modal-header">'
    + '<h3 class="modal-title" style="color:var(--danger);">Konfirmasi Hapus Data</h3>'
    + '<button class="modal-close" onclick="closeModal()" aria-label="Tutup">✕</button>'
    + '</div>'
    + '<div class="confirm-body">'
    + '<div class="confirm-icon danger">' + iconTrash(26) + '</div>'
    + '<div class="confirm-title">Hapus Data Nelayan Ini?</div>'
    + '<p class="confirm-desc">Data yang dihapus akan hilang dari daftar tersimpan dan tidak dapat dikembalikan.</p>'
    + '<div class="confirm-target-box">'
    + '<div><div style="font-weight:600;font-size:14px;">' + escapeHtml(target.nama) + '</div>'
    + '<div style="font-size:11px;color:var(--muted-fg);">' + escapeHtml(target.kabupaten) + ' • ' + target.kategori3T + '</div></div>'
    + '<span class="badge font-mono">' + escapeHtml(target.id) + '</span>'
    + '</div>'
    + '</div>'
    + '<div class="modal-footer">'
    + '<button class="btn" onclick="closeModal()">Batal</button>'
    + '<button class="btn btn-danger-solid" onclick="confirmDeleteNelayan(\'' + target.id + '\')">Ya, Hapus Data</button>'
    + '</div>';
  openModal(html, true);
}

function confirmDeleteNelayan(id) {
  var name = "";
  for (var i = 0; i < state.nelayan.length; i++) { if (state.nelayan[i].id === id) { name = state.nelayan[i].nama; break; } }
  state.nelayan = state.nelayan.filter(function (n) { return n.id !== id; });
  saveNelayanToStorage();
  closeModal();
  showToast("Data " + name + " berhasil dihapus", "info");
  render();
}

function resetData() {
  var html = '<div class="modal-header">'
    + '<h3 class="modal-title">Konfirmasi Reset Dataset</h3>'
    + '<button class="modal-close" onclick="closeModal()" aria-label="Tutup">✕</button>'
    + '</div>'
    + '<div class="confirm-body">'
    + '<div class="confirm-icon warning">' + iconAlert(26) + '</div>'
    + '<div class="confirm-title">Kembalikan ke Dataset Awal?</div>'
    + '<p class="confirm-desc">Seluruh perubahan data lokal, hasil klasifikasi Random Forest, dan perankingan TOPSIS saat ini akan direset ke 120 data simulasi awal.</p>'
    + '</div>'
    + '<div class="modal-footer">'
    + '<button class="btn" onclick="closeModal()">Batal</button>'
    + '<button class="btn btn-danger-solid" onclick="executeResetData()">Ya, Reset Dataset</button>'
    + '</div>';
  openModal(html, true);
}

function executeResetData() {
  state.nelayan = Data.generateNelayanDataset(120, 42);
  state.rfModel = null; state.rfMetrics = null;
  state.rfPredictions = new Map(); state.rfProbabilities = new Map();
  state.topsisResults = [];
  saveNelayanToStorage();
  closeModal();
  showToast("Dataset direset ke data simulasi awal", "info");
  render();
}

/* ===== KLASIFIKASI RF ===== */
function trainRF() {
  if (state.nelayan.length < 20) { showToast("Data nelayan kurang dari 20", "error"); return; }
  state.isTrainingRF = true; render();
  setTimeout(function () {
    var result = RF.trainRandomForest(state.nelayan, {
      nTrees: state.config.nTrees,
      maxDepth: state.config.maxDepth,
      trainRatio: state.config.trainRatio,
      seed: state.config.seed,
    });
    state.rfModel = result.model; state.rfMetrics = result.metrics;
    state.rfPredictions = result.predictions; state.rfProbabilities = result.probabilities;
    var fi = result.metrics.featureImportance;
    var totalFi = 0;
    for (var i = 0; i < RF.FITUR_LIST.length; i++) totalFi += fi[RF.FITUR_LIST[i]];
    if (totalFi > 0) {
      var newWeights = {};
      for (var i = 0; i < RF.FITUR_LIST.length; i++) newWeights[RF.FITUR_LIST[i]] = fi[RF.FITUR_LIST[i]] / totalFi;
      state.topsisWeights = newWeights;
    }
    state.isTrainingRF = false;
    showToast("Model RF selesai dilatih (Seed: " + state.config.seed + ", Split: " + Math.round(state.config.trainRatio * 100) + "/" + Math.round((1 - state.config.trainRatio) * 100) + ")!", "success");
    render();
  }, 100);
}

function renderRFConfigCard() {
  var splitOptions = [
    { val: 0.8, label: "80% Training / 20% Testing (Default)" },
    { val: 0.75, label: "75% Training / 25% Testing" },
    { val: 0.7, label: "70% Training / 30% Testing" },
    { val: 0.6, label: "60% Training / 40% Testing" },
  ];
  var splitHtml = "";
  for (var i = 0; i < splitOptions.length; i++) {
    splitHtml += '<option value="' + splitOptions[i].val + '"' + (state.config.trainRatio === splitOptions[i].val ? " selected" : "") + '>' + splitOptions[i].label + '</option>';
  }
  return '<div class="card"><div class="card-header"><div class="card-title">' + iconSettings() + ' Konfigurasi Hyperparameter & Eksperimen</div><div class="card-desc">Atur parameter Random Forest, random seed, dan rasio split untuk uji sensitivitas penelitian</div></div><div class="card-body"><div class="grid-2"><div class="slider-container"><div class="slider-header"><span class="slider-label">Jumlah Pohon (n_trees)</span><span class="slider-value">' + state.config.nTrees + '</span></div><input type="range" min="5" max="50" step="5" value="' + state.config.nTrees + '" onchange="state.config.nTrees=parseInt(this.value,10);render();"></div><div class="slider-container"><div class="slider-header"><span class="slider-label">Max Depth</span><span class="slider-value">' + state.config.maxDepth + '</span></div><input type="range" min="2" max="10" step="1" value="' + state.config.maxDepth + '" onchange="state.config.maxDepth=parseInt(this.value,10);render();"></div><div class="form-field"><label class="form-label">Random Seed <span style="font-weight:400;color:var(--muted-fg);">(cth: 42, 100, 2026)</span></label><input type="number" class="form-control" min="0" step="1" value="' + state.config.seed + '" onchange="state.config.seed=parseInt(this.value,10)||0;render();"></div><div class="form-field"><label class="form-label">Rasio Split (Train / Test)</label><select class="form-control" onchange="state.config.trainRatio=parseFloat(this.value);render();">' + splitHtml + '</select></div></div></div></div>';
}

function renderKlasifikasi() {
  if (state.isTrainingRF) return '<div class="page-header"><div><div class="page-title">' + iconBrain() + ' Klasifikasi Random Forest</div></div></div><div class="card"><div class="card-body" style="text-align:center;padding:60px;"><div class="spinner" style="width:48px;height:48px;margin:0 auto 16px;color:var(--primary);"></div><h3 style="font-size:16px;">Sedang Melatih Model...</h3><p style="font-size:13px;color:var(--muted-fg);margin-top:4px;">Membangun ' + state.config.nTrees + ' decision trees dengan bootstrap sampling (Seed: ' + state.config.seed + ')</p></div></div>';
  if (!state.rfMetrics) {
    var trainCount = Math.floor(state.nelayan.length * state.config.trainRatio);
    var testCount = state.nelayan.length - trainCount;
    return '<div class="page-header"><div><div class="page-title">' + iconBrain() + ' Klasifikasi Random Forest</div><div class="page-subtitle">Tahap 1: Klasifikasi kelayakan nelayan secara otomatis berdasarkan pola data tabular</div></div><button class="btn btn-primary btn-lg" onclick="trainRF()">' + iconPlay() + ' Latih Model RF</button></div>' + renderRFConfigCard() + '<div class="card" style="border-style:dashed;"><div class="card-body" style="text-align:center;padding:60px;"><div style="font-size:48px;opacity:0.3;">' + iconBrain(48) + '</div><h3 style="font-size:16px;margin-top:12px;">Model Belum Dilatih</h3><p style="font-size:13px;color:var(--muted-fg);max-width:480px;margin:8px auto 0;">Klik tombol <strong>Latih Model RF</strong> di atas untuk memulai klasifikasi. Model akan dilatih pada <strong>' + trainCount + ' data training</strong> dan dievaluasi pada <strong>' + testCount + ' data testing</strong> (Seed: ' + state.config.seed + ').</p></div></div>';
  }
  var m = state.rfMetrics, cm = m.confusionMatrix, cmTotal = cm.tp + cm.fp + cm.tn + cm.fn;
  var fi = m.featureImportance;
  var fiData = [];
  for (var i = 0; i < RF.FITUR_LIST.length; i++) fiData.push({ fitur: RF.FITUR_LABEL[RF.FITUR_LIST[i]], key: RF.FITUR_LIST[i], value: fi[RF.FITUR_LIST[i]] });
  fiData.sort(function (a, b) { return b.value - a.value; });
  var maxFi = 0;
  for (var i = 0; i < fiData.length; i++) if (fiData[i].value > maxFi) maxFi = fiData[i].value;
  var fiColors = ["oklch(0.55 0.14 195)", "oklch(0.65 0.16 165)", "oklch(0.7 0.18 95)", "oklch(0.6 0.18 30)", "oklch(0.55 0.12 280)", "oklch(0.7 0.13 200)", "oklch(0.65 0.13 150)", "oklch(0.7 0.15 60)"];
  var fiBars = "";
  for (var i = 0; i < fiData.length; i++) fiBars += '<div class="bar-row" title="' + escapeHtml(fiData[i].fitur) + ': ' + formatPercent(fiData[i].value, 2) + ' kontribusi"><div class="bar-label" style="width:160px;">' + fiData[i].fitur + '</div><div class="bar-track"><div class="bar-fill" style="width:' + (maxFi > 0 ? (fiData[i].value / maxFi) * 100 : 0) + '%;background:' + fiColors[i % fiColors.length] + '"></div></div><div class="bar-value">' + formatPercent(fiData[i].value, 2) + '</div></div>';

  var html = '<div class="page-header"><div><div class="page-title">' + iconBrain() + ' Klasifikasi Random Forest</div><div class="page-subtitle">Tahap 1: Klasifikasi kelayakan nelayan secara otomatis</div></div><button class="btn btn-primary btn-lg" onclick="trainRF()">' + iconPlay() + ' Latih Ulang Model</button></div>';
  html += renderRFConfigCard();
  html += '<div class="stats-grid">' + metricBox("Accuracy", m.accuracy, "var(--success)", m.accuracy >= 0.8) + metricBox("Precision", m.precision, "var(--primary)") + metricBox("Recall", m.recall, "var(--warning)") + metricBox("F1-Score", m.f1Score, "var(--danger)") + '</div>';
  html += '<div class="card"><div class="card-header" style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;"><div><div class="card-title">' + iconTarget() + ' Confusion Matrix</div><div class="card-desc">Evaluasi pada test set (' + m.testSize + ' data) • Train: ' + m.trainSize + ' data • Seed: ' + m.seed + '</div></div><button class="btn btn-sm" onclick="downloadConfusionMatrixPNG()" title="Unduh Confusion Matrix sebagai gambar PNG">⬇ Unduh PNG</button></div><div class="card-body"><div class="grid-2" style="align-items:center;"><div class="cm-grid"><div></div><div class="cm-header">Prediksi: Layak</div><div class="cm-header">Prediksi: Tidak Layak</div><div class="cm-axis">Aktual: Layak</div><div class="cm-cell cm-tp"><div class="cm-value">' + cm.tp + '</div><div class="cm-label">True Positive</div><div class="cm-pct">' + (cmTotal > 0 ? (cm.tp / cmTotal * 100).toFixed(1) : 0) + '%</div></div><div class="cm-cell cm-fn"><div class="cm-value">' + cm.fn + '</div><div class="cm-label">False Negative</div><div class="cm-pct">' + (cmTotal > 0 ? (cm.fn / cmTotal * 100).toFixed(1) : 0) + '%</div></div><div class="cm-axis">Aktual: Tidak Layak</div><div class="cm-cell cm-fp"><div class="cm-value">' + cm.fp + '</div><div class="cm-label">False Positive</div><div class="cm-pct">' + (cmTotal > 0 ? (cm.fp / cmTotal * 100).toFixed(1) : 0) + '%</div></div><div class="cm-cell cm-tn"><div class="cm-value">' + cm.tn + '</div><div class="cm-label">True Negative</div><div class="cm-pct">' + (cmTotal > 0 ? (cm.tn / cmTotal * 100).toFixed(1) : 0) + '%</div></div></div><div style="text-align:center;"><div style="font-size:36px;font-weight:700;color:var(--primary);">' + formatPercent(m.accuracy, 1) + '</div><div style="font-size:12px;color:var(--muted-fg);">Akurasi Model</div><div style="margin-top:12px;"><span class="badge ' + (m.accuracy >= 0.8 ? "badge-success" : "badge-warning") + '" style="padding:6px 12px;">' + (m.accuracy >= 0.8 ? "✓ Target ≥ 80% tercapai" : "✗ Target ≥ 80% belum tercapai") + '</span></div></div></div></div></div>';
  html += '<div class="card"><div class="card-header" style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;"><div><div class="card-title">' + iconTrend() + ' Feature Importance (Data-Driven Weights)</div><div class="card-desc">Kontribusi setiap fitur terhadap pengurangan Gini impurity — akan digunakan sebagai bobot objektif TOPSIS</div></div><button class="btn btn-sm" onclick="downloadFeatureImportancePNG()" title="Unduh grafik Feature Importance sebagai gambar PNG">⬇ Unduh PNG</button></div><div class="card-body"><div class="chart-bar-horizontal">' + fiBars + '</div><div class="info-box">' + iconInfo() + '<span>Bobot ini bersifat <strong>objektif (data-driven)</strong> karena diturunkan langsung dari kontribusi setiap fitur dalam model Random Forest. Berbeda dengan AHP/SAW konvensional yang bergantung penilaian subjektif pakar, bobot RF mencerminkan pola historis dari data DKP & BPS yang sebenarnya.</span></div></div></div>';
  return html;
}

/* ===== TOPSIS ===== */
function runTOPSISAction() {
  var eligibleCount = state.rfPredictions.size > 0 ? state.nelayan.filter(function (n) { return state.rfPredictions.get(n.id) === "Layak"; }).length : state.nelayan.length;
  if (eligibleCount === 0) { showToast("Tidak ada nelayan yang diklasifikasikan Layak. Latih RF terlebih dahulu.", "error"); return; }
  state.isRunningTOPSIS = true; render();
  setTimeout(function () {
    var eligible = state.nelayan;
    if (state.rfPredictions.size > 0) eligible = state.nelayan.filter(function (n) { return state.rfPredictions.get(n.id) === "Layak"; });
    state.topsisResults = TOPSIS.runTOPSIS(eligible, state.topsisWeights, state.rfProbabilities);
    state.isRunningTOPSIS = false;
    showToast("Perankingan TOPSIS selesai! " + eligibleCount + " nelayan di-rank.", "success");
    render();
  }, 100);
}

function renderRanking() {
  var eligibleCount = state.rfPredictions.size > 0 ? state.nelayan.filter(function (n) { return state.rfPredictions.get(n.id) === "Layak"; }).length : state.nelayan.length;
  if (state.isRunningTOPSIS) return '<div class="page-header"><div><div class="page-title">' + iconTrophy() + ' Perankingan TOPSIS</div></div></div><div class="card"><div class="card-body" style="text-align:center;padding:60px;"><div class="spinner" style="width:48px;height:48px;margin:0 auto 16px;color:var(--primary);"></div><h3 style="font-size:16px;">Sedang Menghitung TOPSIS...</h3><p style="font-size:13px;color:var(--muted-fg);margin-top:4px;">Memproses ' + eligibleCount + ' nelayan eligible melalui 5 langkah TOPSIS</p></div></div>';
  if (state.topsisResults.length === 0) {
    var warningRf = state.rfPredictions.size === 0 ? '<div class="info-box warning">' + iconInfo() + '<span><strong>Model Random Forest belum dilatih.</strong> TOPSIS dapat dijalankan dengan bobot default pakar, namun untuk hasil data-driven disarankan latih RF terlebih dahulu.</span></div>' : "";
    return '<div class="page-header"><div><div class="page-title">' + iconTrophy() + ' Perankingan TOPSIS</div><div class="page-subtitle">Tahap 2: Rank prioritas penerima bantuan berdasarkan skor kedekatan Ci</div></div><button class="btn btn-primary btn-lg" onclick="runTOPSISAction()" ' + (eligibleCount === 0 ? "disabled" : "") + '>' + iconPlay() + ' Jalankan TOPSIS</button></div><div class="card"><div class="card-header"><div class="card-title">' + iconList() + ' Konfigurasi Kuota Bantuan</div><div class="card-desc">Jumlah nelayan yang akan direkomendasikan menerima bantuan</div></div><div class="card-body"><div style="display:grid;grid-template-columns:2fr 1fr;gap:16px;align-items:end;"><div class="slider-container"><div class="slider-header"><span class="slider-label">Kuota Penerima Bantuan</span><span class="slider-value">' + state.topsisQuota + ' nelayan</span></div><input type="range" min="5" max="' + Math.max(10, eligibleCount) + '" step="1" value="' + state.topsisQuota + '" onchange="state.topsisQuota=parseInt(this.value);render();"></div><div style="padding:12px;background:var(--muted);border-radius:8px;text-align:center;"><div style="font-size:11px;color:var(--muted-fg);">Eligible dari RF</div><div style="font-size:24px;font-weight:700;color:var(--primary);">' + eligibleCount + '</div><div style="font-size:10px;color:var(--muted-fg);">dari ' + state.nelayan.length + ' total</div></div></div></div></div>' + warningRf + '<div class="card" style="border-style:dashed;"><div class="card-body" style="text-align:center;padding:60px;"><div style="font-size:48px;opacity:0.3;">' + iconTrophy(48) + '</div><h3 style="font-size:16px;margin-top:12px;">TOPSIS Belum Dijalankan</h3><p style="font-size:13px;color:var(--muted-fg);max-width:480px;margin:8px auto 0;">Klik tombol <strong>Jalankan TOPSIS</strong> untuk menghitung perankingan prioritas nelayan berdasarkan bobot dari Random Forest.</p></div></div>';
  }
  var results = state.topsisResults, top3 = results.slice(0, 3), topResults = results.slice(0, state.topsisQuota);
  var weightsData = [];
  for (var i = 0; i < RF.FITUR_LIST.length; i++) weightsData.push({ label: RF.FITUR_LABEL[RF.FITUR_LIST[i]], value: state.topsisWeights[RF.FITUR_LIST[i]], isBenefit: TOPSIS.BENEFIT_CRITERIA.indexOf(RF.FITUR_LIST[i]) !== -1 });
  weightsData.sort(function (a, b) { return b.value - a.value; });
  var maxW = 0;
  for (var i = 0; i < weightsData.length; i++) if (weightsData[i].value > maxW) maxW = weightsData[i].value;
  var weightBars = "";
  for (var i = 0; i < weightsData.length; i++) weightBars += '<div class="bar-row" title="' + escapeHtml(weightsData[i].label) + ': ' + formatPercent(weightsData[i].value, 2) + ' (' + (weightsData[i].isBenefit ? 'Benefit' : 'Cost') + ')"><div class="bar-label" style="width:160px;">' + weightsData[i].label + '</div><div class="bar-track"><div class="bar-fill" style="width:' + (maxW > 0 ? (weightsData[i].value / maxW) * 100 : 0) + '%;background:' + (weightsData[i].isBenefit ? "oklch(0.65 0.16 165)" : "oklch(0.6 0.18 30)") + '"></div></div><div class="bar-value">' + formatPercent(weightsData[i].value, 2) + '</div></div>';
  var podiumHtml = "";
  for (var i = 0; i < top3.length; i++) {
    var r = top3[i];
    podiumHtml += '<div class="podium-item podium-' + (i + 1) + '" title="Peringkat #' + r.rank + ': ' + escapeHtml(r.nama) + ' — Ci=' + r.ci.toFixed(3) + '"><div style="font-size:24px;margin:0 auto 4px;">' + (i === 0 ? "👑" : i === 1 ? "🥈" : "🥉") + '</div><div class="podium-rank">Peringkat #' + r.rank + '</div><div class="podium-name">' + escapeHtml(r.nama) + '</div><div class="podium-kab">' + r.kabupaten + '</div><div class="podium-ci">' + r.ci.toFixed(3) + '</div><div class="podium-ci-label">Ci score</div></div>';
  }
  var tableHtml = "";
  for (var i = 0; i < topResults.length; i++) {
    var r = topResults[i];
    tableHtml += '<tr><td><div style="width:28px;height:28px;border-radius:50%;background:' + (r.rank <= 3 ? "var(--primary)" : r.rank <= 10 ? "var(--accent)" : "var(--muted)") + ';color:' + (r.rank <= 3 ? "var(--primary-fg)" : "var(--muted-fg)") + ';display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;">' + r.rank + '</div></td><td><div style="font-weight:500;">' + escapeHtml(r.nama) + '</div></td><td class="hide-mobile">' + r.kabupaten + '</td><td class="hide-mobile"><span class="badge">' + r.kategori3T + '</span></td><td class="text-right hide-mobile">' + formatRupiahShort(r.pendapatanBulanan) + '</td><td class="text-right hide-mobile">' + formatNumber(r.jumlahTangkapanBulan) + ' kg</td><td class="text-center hide-mobile">' + r.jumlahTanggungan + '</td><td class="text-right font-mono font-bold text-primary">' + r.ci.toFixed(3) + '</td></tr>';
  }
  var html = '<div class="page-header"><div><div class="page-title">' + iconTrophy() + ' Perankingan TOPSIS</div><div class="page-subtitle">Tahap 2: Rank prioritas penerima bantuan berdasarkan skor kedekatan Ci</div></div><div style="display:flex;gap:8px;flex-wrap:wrap;"><button class="btn" onclick="exportTopsisCSV()" title="Unduh seluruh hasil ranking lengkap dengan nilai Ci, di+, di-, dan probabilitas RF">⬇ Ekspor Ranking CSV</button><button class="btn btn-primary btn-lg" onclick="runTOPSISAction()">Hitung Ulang TOPSIS</button></div></div>';
  html += '<div class="card"><div class="card-header"><div class="card-title">' + iconList() + ' Konfigurasi Kuota Bantuan</div></div><div class="card-body"><div class="slider-container"><div class="slider-header"><span class="slider-label">Kuota Penerima Bantuan</span><span class="slider-value">' + state.topsisQuota + ' nelayan</span></div><input type="range" min="5" max="' + Math.max(10, results.length) + '" step="1" value="' + state.topsisQuota + '" onchange="state.topsisQuota=parseInt(this.value);render();"></div></div></div>';
  html += '<div class="card"><div class="card-header" style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;"><div><div class="card-title">' + iconTrend() + ' Bobot Kriteria TOPSIS</div><div class="card-desc">' + (state.rfMetrics ? "Bersumber dari Feature Importance Random Forest (data-driven)" : "Bersumber dari default pakar (RF belum dilatih)") + '</div></div><button class="btn btn-sm" onclick="downloadWeightsChartPNG()" title="Unduh grafik sebagai gambar PNG">⬇ Unduh PNG</button></div><div class="card-body"><div class="chart-bar-horizontal">' + weightBars + '</div><div style="display:flex;gap:16px;margin-top:12px;font-size:10px;"><span style="display:flex;align-items:center;gap:6px;"><span style="width:10px;height:10px;background:oklch(0.65 0.16 165);border-radius:2px;"></span>Benefit</span><span style="display:flex;align-items:center;gap:6px;"><span style="width:10px;height:10px;background:oklch(0.6 0.18 30);border-radius:2px;"></span>Cost</span></div></div></div>';
  html += '<div class="card"><div class="card-header" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;"><div class="card-title">Top 3 Prioritas Tertinggi</div><button class="btn btn-sm" onclick="downloadTop3PodiumPNG()" title="Unduh podium Top 3 sebagai gambar PNG">⬇ Unduh PNG</button></div><div class="card-body"><div class="podium">' + podiumHtml + '</div></div></div>';
  html += '<div class="card"><div class="card-header"><div class="card-title">' + iconList() + ' Hasil Perankingan (' + topResults.length + ' dari ' + results.length + ')</div><div class="card-desc">Diurutkan berdasarkan skor Ci (Closeness Coefficient)</div></div><div class="table-wrapper"><table><thead><tr><th>Rank</th><th>Nama</th><th class="hide-mobile">Kabupaten</th><th class="hide-mobile">3T</th><th class="text-right hide-mobile">Pendapatan</th><th class="text-right hide-mobile">Tangkapan</th><th class="text-center hide-mobile">Tanggungan</th><th class="text-right">Ci</th></tr></thead><tbody>' + tableHtml + '</tbody></table></div></div>';
  return html;
}

/* ===== LAPORAN ===== */
function renderLaporan() {
  var topResults = state.topsisResults.slice(0, state.topsisQuota);
  var layakRf = 0;
  if (state.rfPredictions.size > 0) { var preds = Array.from(state.rfPredictions.values()); for (var i = 0; i < preds.length; i++) if (preds[i] === "Layak") layakRf++; }
  var totalPendapatan = 0;
  for (var i = 0; i < topResults.length; i++) totalPendapatan += topResults[i].pendapatanBulanan;
  var avgPendapatan = topResults.length > 0 ? totalPendapatan / topResults.length : 0;
  var kabSet = {};
  for (var i = 0; i < topResults.length; i++) kabSet[topResults[i].kabupaten] = true;
  var kabCount = Object.keys(kabSet).length;
  var byKategori = { Terdepan: 0, Terluar: 0, Tertinggal: 0 };
  for (var i = 0; i < topResults.length; i++) byKategori[topResults[i].kategori3T] = (byKategori[topResults[i].kategori3T] || 0) + 1;
  var tableHtml = "";
  if (topResults.length > 0) {
    for (var i = 0; i < topResults.length; i++) {
      var r = topResults[i];
      tableHtml += '<tr><td style="font-weight:700;color:var(--primary);">' + r.rank + '</td><td class="font-mono" style="font-size:10px;">' + r.id + '</td><td style="font-weight:500;">' + escapeHtml(r.nama) + '</td><td class="hide-mobile">' + r.kabupaten + '</td><td class="hide-mobile">' + r.kategori3T + '</td><td class="text-right hide-mobile">' + formatRupiah(r.pendapatanBulanan) + '</td><td class="text-center hide-mobile">' + r.jumlahTanggungan + '</td><td class="text-right font-mono font-bold text-primary">' + r.ci.toFixed(4) + '</td></tr>';
    }
  }
  var exportBtnHtml = state.topsisResults.length > 0 ? '<button class="btn" onclick="exportTopsisCSV()">⬇ Ekspor Ranking CSV</button>' : "";
  var html = '<div class="page-header"><div><div class="page-title">' + iconReport() + ' Laporan Distribusi Bantuan</div><div class="page-subtitle">Rapor ringkas hasil analisis SPK Hybrid RF-TOPSIS</div></div><div style="display:flex;gap:8px;flex-wrap:wrap;">' + exportBtnHtml + '<button class="btn btn-primary" onclick="window.print()">🖨 Cetak / Simpan PDF</button></div></div>';
  html += '<div class="card"><div class="card-body" style="padding:24px;">';
  html += '<div style="display:flex;justify-content:space-between;align-items:start;border-bottom:1px solid var(--border);padding-bottom:16px;margin-bottom:16px;flex-wrap:wrap;gap:12px;"><div><h3 style="font-size:18px;font-weight:700;">Laporan Hasil SPK Hybrid RF-TOPSIS</h3><p style="font-size:12px;color:var(--muted-fg);">Evaluasi & Optimalisasi Distribusi Bantuan Nelayan Wilayah 3T NTT</p></div><div style="font-size:11px;color:var(--muted-fg);text-align:right;"><div>📅 ' + formatDateID(new Date()) + '</div><div>📍 Provinsi Nusa Tenggara Timur</div></div></div>';
  html += '<div style="margin-bottom:16px;"><h4 style="font-size:14px;font-weight:600;color:var(--primary);margin-bottom:8px;">Ringkasan Eksekutif</h4><p style="font-size:13px;line-height:1.6;color:var(--muted-fg);">Sistem Pendukung Keputusan (SPK) Hybrid berbasis Random Forest dan TOPSIS telah menganalisis <strong>' + state.nelayan.length + ' nelayan</strong> di wilayah 3T Provinsi NTT. Dari analisis tersebut, <strong>' + layakRf + '</strong> nelayan diklasifikasikan <strong>Layak</strong> menerima bantuan' + (state.rfMetrics ? ' dengan akurasi <strong>' + formatPercent(state.rfMetrics.accuracy, 1) + '</strong>' : "") + '. Selanjutnya, metode TOPSIS melakukan perankingan prioritas berdasarkan bobot data-driven dari Feature Importance RF, menghasilkan <strong>' + state.topsisQuota + ' rekomendasi</strong> penerima bantuan prioritas.</p></div>';
  html += '<hr style="border:0;border-top:1px solid var(--border);margin:16px 0;">';
  html += '<div style="margin-bottom:16px;"><h4 style="font-size:14px;font-weight:600;color:var(--primary);margin-bottom:12px;">Metrik Kinerja Model</h4><div class="stats-grid">' + reportStatBox("Total Data", formatNumber(state.nelayan.length), "DKP & BPS NTT") + reportStatBox("Akurasi RF", state.rfMetrics ? formatPercent(state.rfMetrics.accuracy, 1) : "-", state.rfMetrics ? "Train: " + state.rfMetrics.trainSize + " • Test: " + state.rfMetrics.testSize + " • Seed: " + state.rfMetrics.seed : "Belum dilatih", state.rfMetrics && state.rfMetrics.accuracy >= 0.8 ? "success" : "warning") + reportStatBox("Layak (RF)", formatNumber(layakRf), "Dari " + state.nelayan.length + " nelayan") + reportStatBox("Rekomendasi", formatNumber(state.topsisQuota), "Top prioritas TOPSIS") + '</div></div>';
  if (topResults.length > 0) {
    html += '<hr style="border:0;border-top:1px solid var(--border);margin:16px 0;">';
    html += '<div style="margin-bottom:16px;"><h4 style="font-size:14px;font-weight:600;color:var(--primary);margin-bottom:12px;">Distribusi Geografis Penerima</h4><div class="stats-grid">' + reportStatBox("Kabupaten", String(kabCount), "Pesisir NTT") + reportStatBox("Rata-rata Pendapatan", formatRupiahShort(avgPendapatan), "Penerima") + reportStatBox("Terdepan", String(byKategori.Terdepan), "Penerima") + reportStatBox("Tertinggal", String(byKategori.Tertinggal), "Penerima") + '</div></div>';
    html += '<hr style="border:0;border-top:1px solid var(--border);margin:16px 0;">';
    html += '<div style="margin-bottom:16px;"><h4 style="font-size:14px;font-weight:600;color:var(--primary);margin-bottom:12px;">Daftar Rekomendasi Penerima Bantuan Prioritas</h4><div class="table-wrapper"><table style="font-size:12px;"><thead><tr><th>No.</th><th>ID</th><th>Nama</th><th class="hide-mobile">Kabupaten</th><th class="hide-mobile">3T</th><th class="text-right hide-mobile">Pendapatan</th><th class="text-center hide-mobile">Tanggungan</th><th class="text-right">Skor Ci</th></tr></thead><tbody>' + tableHtml + '</tbody></table></div></div>';
  } else {
    html += '<div style="text-align:center;padding:40px;color:var(--muted-fg);"><p>Jalankan klasifikasi RF dan TOPSIS terlebih dahulu untuk melihat laporan lengkap.</p></div>';
  }
  html += '<hr style="border:0;border-top:1px solid var(--border);margin:16px 0;">';
  html += '<div style="font-size:11px;color:var(--muted-fg);line-height:1.6;"><p style="margin-bottom:6px;">ℹ Laporan ini dihasilkan oleh prototipe SPK Hybrid RF-TOPSIS sebagai bagian dari penelitian dana internal Universitas Muhammadiyah Kupang. TKT 4-5.</p>' + (state.rfMetrics ? "<p>✓ Model RF dilatih dengan " + state.rfMetrics.jumlahPohon + " pohon (Seed: " + state.rfMetrics.seed + "), akurasi " + formatPercent(state.rfMetrics.accuracy, 2) + (state.rfMetrics.accuracy >= 0.8 ? ". Target tercapai." : ". Target ≥80% belum tercapai.") + "</p>" : "") + '</div>';
  html += '<hr style="border:0;border-top:1px solid var(--border);margin:16px 0;">';
  html += '<div style="text-align:center;font-size:10px;color:var(--muted-fg);padding-top:8px;"><p>Dokumen ini dihasilkan otomatis oleh Sistem SPK Hybrid RF-TOPSIS</p><p style="margin-top:4px;">Tim Peneliti: Muhamad Fauzi, S.Kom., M.Kom. • Sarwono • Mahibuna M. Said • Jumiati Dapat Balawala</p><p style="margin-top:4px;">Universitas Muhammadiyah Kupang • FISIP • Ilmu Politik • 2026</p></div>';
  html += '</div></div>';
  return html;
}

function reportStatBox(label, value, desc, status) {
  var color = status === "success" ? "var(--success)" : status === "warning" ? "var(--warning)" : "var(--fg)";
  return '<div style="padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--card);"><div style="font-size:10px;color:var(--muted-fg);">' + label + '</div><div style="font-size:18px;font-weight:700;color:' + color + ';margin-top:4px;">' + value + '</div>' + (desc ? '<div style="font-size:10px;color:var(--muted-fg);margin-top:2px;">' + desc + '</div>' : "") + '</div>';
}

/* ===== START APLIKASI ===== */
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}