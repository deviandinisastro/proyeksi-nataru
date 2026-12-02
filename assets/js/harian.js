/**
 * ==============================================================================
 * HARIAN.JS: MODUL 2 - TREN HARIAN MULTIMODA 18 HARI OPERASIONAL POSKO
 * Sistem Penunjang Keputusan (DSS) Nataru 2026/2027 - Pusdatin Kemenhub
 * Fitur: 4 KPI Dinamis per Moda, Toggle Grafik Batang vs Garis, Tanggal Lengkap,
 *        Anotasi Puncak Otomatis, Garis Rata-Rata Harian, & Ekspor CSV
 * ==============================================================================
 */

let harianState = {
  metric: 'penumpang', // 'penumpang' | 'sarana'
  mode: 'TOTAL SELURUH MODA',
  chartType: 'bar', // 'bar' | 'line' (Default: Batang Komparasi 3 Tahun)
  initialized: false
};

// Pemetaan Tanggal Operasional Resmi Posko Nataru 2026/2027 (H = 25 Des 2026)
const NATARU_DATE_MAP = {
  'H-7':  { short: '18 Des', full: '18 Des 2026' },
  'H-6':  { short: '19 Des', full: '19 Des 2026' },
  'H-5':  { short: '20 Des', full: '20 Des 2026' },
  'H-4':  { short: '21 Des', full: '21 Des 2026' },
  'H-3':  { short: '22 Des', full: '22 Des 2026' },
  'H-2':  { short: '23 Des', full: '23 Des 2026' },
  'H-1':  { short: '24 Des', full: '24 Des 2026' },
  'H':    { short: '25 Des', full: '25 Des 2026' },
  'H+1':  { short: '26 Des', full: '26 Des 2026' },
  'H+2':  { short: '27 Des', full: '27 Des 2026' },
  'H+3':  { short: '28 Des', full: '28 Des 2026' },
  'H+4':  { short: '29 Des', full: '29 Des 2026' },
  'H+5':  { short: '30 Des', full: '30 Des 2026' },
  'H+6':  { short: '31 Des', full: '31 Des 2026' },
  'H+7':  { short: '1 Jan',  full: '1 Jan 2027'  },
  'H+8':  { short: '2 Jan',  full: '2 Jan 2027'  },
  'H+9':  { short: '3 Jan',  full: '3 Jan 2027'  },
  'H+10': { short: '4 Jan',  full: '4 Jan 2027'  }
};

function getNataruDateInfo(hariPosko) {
  return NATARU_DATE_MAP[hariPosko] || { short: hariPosko, full: hariPosko };
}

function renderHarianModule() {
  const data = window.DSS_STATE.data;
  if (!data) return;

  if (!harianState.initialized) {
    setupHarianControls();
    harianState.initialized = true;
  }

  updateHarianView();

  // Resize Plotly chart saat tab dibuka agar pas dengan lebar kontainer
  setTimeout(() => {
    const chartEl = document.getElementById('harian-timeseries-chart');
    if (chartEl && window.Plotly) {
      Plotly.Plots.resize(chartEl);
    }
  }, 50);
}

/**
 * Setup Event Listeners untuk Toggle Metrik, Dropdown Moda, Toggle Batang/Garis & Ekspor CSV
 */
const PUBLIC_TRANSIT_5_MODES = [
  'Angkutan Udara',
  'Kereta Api',
  'Angkutan SDP',
  'Angkutan Jalan',
  'Angkutan Laut'
];

const ROAD_NETWORK_2_MODES = [
  'Jalan Tol',
  'Jalan Arteri'
];

/**
 * Hitung agregat harian dinamis (18 hari) untuk gabungan beberapa moda tertentu
 */
function buildCompositeDailyRecords(saranaDataObj, modeKeys) {
  const validLists = modeKeys.map(k => saranaDataObj[k]).filter(arr => Array.isArray(arr) && arr.length > 0);
  if (validLists.length === 0) return [];
  const base = validLists[0];
  return base.map((row, idx) => {
    let v24 = 0, v25 = 0, v26 = 0;
    validLists.forEach(list => {
      const r = list[idx];
      if (r) {
        v24 += (r.vol_2024 || 0);
        v25 += (r.vol_2025 || 0);
        v26 += (r.vol_2026 || 0);
      }
    });
    return {
      hari_posko: row.hari_posko,
      hari_pekan: row.hari_pekan,
      vol_2024: v24,
      vol_2025: v25,
      vol_2026: v26
    };
  });
}

function getActiveHarianRecords(data) {
  if (!data) return [];
  if (harianState.metric === 'penumpang') {
    return (data.harian_penumpang && data.harian_penumpang.data[harianState.mode]) || [];
  }
  const saranaObj = (data.harian_sarana && data.harian_sarana.data) || {};
  if (harianState.mode === 'TOTAL_ARMADA_5MODA') {
    return buildCompositeDailyRecords(saranaObj, PUBLIC_TRANSIT_5_MODES);
  }
  if (harianState.mode === 'TOTAL_JARINGAN_JALAN') {
    return buildCompositeDailyRecords(saranaObj, ROAD_NETWORK_2_MODES);
  }
  return saranaObj[harianState.mode] || [];
}

function getActiveHarianLabel() {
  if (harianState.mode === 'TOTAL_ARMADA_5MODA') return 'Total Armada Angkutan Umum (5 Moda)';
  if (harianState.mode === 'TOTAL_JARINGAN_JALAN') return 'Total Jaringan Jalan (Tol & Arteri)';
  return harianState.mode;
}

function getActiveHarianUnit() {
  if (harianState.metric === 'penumpang') return { short: 'orang', long: 'orang' };
  if (
    harianState.mode === 'TOTAL_JARINGAN_JALAN' ||
    harianState.mode === 'Jalan Tol' ||
    harianState.mode === 'Jalan Arteri'
  ) {
    return { short: 'kendaraan', long: 'kendaraan' };
  }
  return { short: 'armada', long: 'armada' };
}

function setupHarianControls() {
  const btnPenumpang = document.getElementById('btn-metric-penumpang');
  const btnSarana = document.getElementById('btn-metric-sarana');
  const btnBar = document.getElementById('btn-chart-bar');
  const btnLine = document.getElementById('btn-chart-line');
  const modeSelect = document.getElementById('select-harian-moda');
  const btnExport = document.getElementById('btn-export-harian-csv');

  if (btnPenumpang && btnSarana) {
    btnPenumpang.addEventListener('click', () => {
      if (harianState.metric === 'penumpang') return;
      harianState.metric = 'penumpang';
      harianState.mode = 'TOTAL SELURUH MODA';
      updateMetricButtons();
      populateModeDropdown();
      updateHarianView();
    });

    btnSarana.addEventListener('click', () => {
      if (harianState.metric === 'sarana') return;
      harianState.metric = 'sarana';
      // Default Apple-to-Apple: Total Armada 5 Moda Angkutan Umum (421.470 armada)
      harianState.mode = 'TOTAL_ARMADA_5MODA';
      updateMetricButtons();
      populateModeDropdown();
      updateHarianView();
    });
  }

  if (btnBar && btnLine) {
    btnBar.addEventListener('click', () => {
      if (harianState.chartType === 'bar') return;
      harianState.chartType = 'bar';
      updateChartTypeButtons();
      updateHarianView();
    });

    btnLine.addEventListener('click', () => {
      if (harianState.chartType === 'line') return;
      harianState.chartType = 'line';
      updateChartTypeButtons();
      updateHarianView();
    });
  }

  if (modeSelect) {
    modeSelect.addEventListener('change', (e) => {
      harianState.mode = e.target.value;
      updateHarianView();
    });
  }

  if (btnExport) {
    btnExport.addEventListener('click', () => {
      exportHarianCSV();
    });
  }

  updateMetricButtons();
  updateChartTypeButtons();
  populateModeDropdown();
}

/**
 * Update Tampilan Tombol Metrik (Active vs Inactive)
 */
function updateMetricButtons() {
  const btnPenumpang = document.getElementById('btn-metric-penumpang');
  const btnSarana = document.getElementById('btn-metric-sarana');
  if (!btnPenumpang || !btnSarana) return;

  if (harianState.metric === 'penumpang') {
    btnPenumpang.className = 'px-4 py-1.5 text-xs font-bold rounded-md bg-gov-navy text-white shadow-xs transition-all flex items-center gap-1.5 cursor-pointer';
    btnSarana.className = 'px-4 py-1.5 text-xs font-semibold rounded-md text-gov-muted hover:text-gov-text transition-all flex items-center gap-1.5 cursor-pointer';
  } else {
    btnPenumpang.className = 'px-4 py-1.5 text-xs font-semibold rounded-md text-gov-muted hover:text-gov-text transition-all flex items-center gap-1.5 cursor-pointer';
    btnSarana.className = 'px-4 py-1.5 text-xs font-bold rounded-md bg-gov-navy text-white shadow-xs transition-all flex items-center gap-1.5 cursor-pointer';
  }
}

/**
 * Update Tampilan Tombol Toggle Jenis Grafik (Batang vs Garis)
 */
function updateChartTypeButtons() {
  const btnBar = document.getElementById('btn-chart-bar');
  const btnLine = document.getElementById('btn-chart-line');
  if (!btnBar || !btnLine) return;

  if (harianState.chartType === 'bar') {
    btnBar.className = 'px-2.5 py-1 text-[11px] font-bold rounded-md bg-gov-navy text-white shadow-2xs transition-all flex items-center gap-1 cursor-pointer';
    btnLine.className = 'px-2.5 py-1 text-[11px] font-semibold rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all flex items-center gap-1 cursor-pointer';
  } else {
    btnBar.className = 'px-2.5 py-1 text-[11px] font-semibold rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-all flex items-center gap-1 cursor-pointer';
    btnLine.className = 'px-2.5 py-1 text-[11px] font-bold rounded-md bg-gov-navy text-white shadow-2xs transition-all flex items-center gap-1 cursor-pointer';
  }
}

/**
 * Isi Dropdown Pilihan Moda Sesuai Metrik Aktif (Ringkas, Rapi, & Terkelompok Bersih)
 */
function populateModeDropdown() {
  const data = window.DSS_STATE.data;
  const select = document.getElementById('select-harian-moda');
  if (!select || !data) return;

  if (harianState.metric === 'penumpang') {
    const labelMap = {
      'TOTAL SELURUH MODA': 'Semua Moda (5 Moda)',
      'Angkutan Udara': 'Angkutan Udara',
      'Kereta Api': 'Kereta Api',
      'Angkutan SDP': 'Penyeberangan (ASDP)',
      'Angkutan Jalan': 'Angkutan Jalan',
      'Angkutan Laut': 'Angkutan Laut'
    };
    const order = ['TOTAL SELURUH MODA', 'Angkutan Udara', 'Kereta Api', 'Angkutan SDP', 'Angkutan Jalan', 'Angkutan Laut'];
    const available = Object.keys(data.harian_penumpang.data);
    const ordered = order.filter(k => available.includes(k)).concat(available.filter(k => !order.includes(k)));

    select.innerHTML = ordered.map(m => `
      <option value="${m}" ${m === harianState.mode ? 'selected' : ''}>
        ${labelMap[m] || m}
      </option>
    `).join('');
  } else {
    // Metrik Sarana / Kendaraan: 2 grup pendek & bersih (Angkutan Umum vs Jaringan Jalan)
    select.innerHTML = `
      <optgroup label="Angkutan Umum (Armada)">
        <option value="TOTAL_ARMADA_5MODA" ${harianState.mode === 'TOTAL_ARMADA_5MODA' ? 'selected' : ''}>Semua Moda (5 Moda)</option>
        <option value="Angkutan Udara" ${harianState.mode === 'Angkutan Udara' ? 'selected' : ''}>Angkutan Udara</option>
        <option value="Kereta Api" ${harianState.mode === 'Kereta Api' ? 'selected' : ''}>Kereta Api</option>
        <option value="Angkutan SDP" ${harianState.mode === 'Angkutan SDP' ? 'selected' : ''}>Penyeberangan (ASDP)</option>
        <option value="Angkutan Jalan" ${harianState.mode === 'Angkutan Jalan' ? 'selected' : ''}>Angkutan Jalan</option>
        <option value="Angkutan Laut" ${harianState.mode === 'Angkutan Laut' ? 'selected' : ''}>Angkutan Laut</option>
      </optgroup>
      <optgroup label="Jaringan Jalan (Kendaraan)">
        <option value="TOTAL_JARINGAN_JALAN" ${harianState.mode === 'TOTAL_JARINGAN_JALAN' ? 'selected' : ''}>Semua Jalan (Tol &amp; Arteri)</option>
        <option value="Jalan Tol" ${harianState.mode === 'Jalan Tol' ? 'selected' : ''}>Jalan Tol</option>
        <option value="Jalan Arteri" ${harianState.mode === 'Jalan Arteri' ? 'selected' : ''}>Jalan Arteri</option>
      </optgroup>
    `;
  }
}

/**
 * Refresh KPI Dinamis, Grafik Plotly, dan Tabel Harian
 */
function updateHarianView() {
  const data = window.DSS_STATE.data;
  if (!data) return;

  const records = getActiveHarianRecords(data);

  renderHarianKPICards(records);
  renderHarianPlotlyChart(records);
  renderHarianTable(records);

  // Refresh Lucide Icons
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
}

/**
 * Render 4 Kartu KPI Ringkasan Dinamis (Mengikuti Metrik & Moda Terpilih)
 */
function renderHarianKPICards(records) {
  const container = document.getElementById('harian-kpi-cards');
  if (!container || !records || records.length === 0) return;

  const unitShort = getActiveHarianUnit().short;
  const tot2024 = records.reduce((s, r) => s + (r.vol_2024 || 0), 0);
  const tot2025 = records.reduce((s, r) => s + (r.vol_2025 || 0), 0);
  const tot2026 = records.reduce((s, r) => s + (r.vol_2026 || 0), 0);
  const mean2026 = Math.round(tot2026 / records.length);
  const yoyPct = tot2025 > 0 ? ((tot2026 - tot2025) / tot2025) * 100 : 0;

  // Cari hari puncak tertinggi proyeksi 2026 untuk moda aktif
  let peakRec = records[0];
  records.forEach(r => {
    if ((r.vol_2026 || 0) > (peakRec.vol_2026 || 0)) peakRec = r;
  });
  const peakDate = getNataruDateInfo(peakRec.hari_posko);
  const surgeRatio = mean2026 > 0 ? ((peakRec.vol_2026 || 0) / mean2026).toFixed(2).replace('.', ',') : '1,00';

  container.innerHTML = `
    <!-- KPI 1: Total Nataru 2024 -->
    <div class="kpi-card p-4 rounded-xl bg-white dark:bg-slate-900 border border-gov-border dark:border-slate-800 shadow-xs flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <span class="text-[11px] font-bold text-gov-muted dark:text-slate-400 uppercase tracking-wider">Realisasi 2024 (18H)</span>
          <span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">Historis</span>
        </div>
        <div class="text-xl font-extrabold text-slate-700 dark:text-slate-200 num-tabular">
          ${formatNumber(tot2024)}
          <span class="text-[11px] font-normal text-slate-400">${unitShort}</span>
        </div>
      </div>
      <div class="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex justify-between">
        <span>Rerata harian:</span>
        <span class="font-semibold text-slate-700 dark:text-slate-300 num-tabular">${formatNumber(Math.round(tot2024 / records.length))}/hari</span>
      </div>
    </div>

    <!-- KPI 2: Total Nataru 2025 -->
    <div class="kpi-card p-4 rounded-xl bg-white dark:bg-slate-900 border border-gov-border dark:border-slate-800 shadow-xs flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <span class="text-[11px] font-bold text-gov-muted dark:text-slate-400 uppercase tracking-wider">Realisasi 2025 (18H)</span>
          <span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 dark:bg-blue-950/50 text-gov-navy dark:text-sky-300 border border-blue-200 dark:border-blue-800">Baseline</span>
        </div>
        <div class="text-xl font-extrabold text-gov-navy dark:text-sky-300 num-tabular">
          ${formatNumber(tot2025)}
          <span class="text-[11px] font-normal text-slate-400">${unitShort}</span>
        </div>
      </div>
      <div class="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex justify-between">
        <span>Rerata harian:</span>
        <span class="font-semibold text-slate-700 dark:text-slate-300 num-tabular">${formatNumber(Math.round(tot2025 / records.length))}/hari</span>
      </div>
    </div>

    <!-- KPI 3: Proyeksi 2026/2027 -->
    <div class="kpi-card p-4 rounded-xl bg-gov-azure_light/70 dark:bg-blue-950/25 border border-gov-azure/30 dark:border-blue-800/50 shadow-xs flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <span class="text-[11px] font-bold text-gov-navy dark:text-sky-300 uppercase tracking-wider">Proyeksi 2026/2027</span>
          <span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${yoyPct >= 0 ? 'bg-emerald-50 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800' : 'bg-rose-50 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800'}">
            ${formatPercent(yoyPct)} YoY
          </span>
        </div>
        <div class="text-xl font-extrabold text-gov-navy dark:text-sky-300 num-tabular">
          ${formatNumber(tot2026)}
          <span class="text-[11px] font-normal text-gov-muted dark:text-sky-300/70">${unitShort}</span>
        </div>
      </div>
      <div class="pt-2 mt-2 border-t border-gov-azure/20 dark:border-blue-800/40 text-[11px] text-slate-600 dark:text-slate-300 flex justify-between">
        <span>Rerata harian:</span>
        <span class="font-bold text-gov-navy dark:text-sky-300 num-tabular">${formatNumber(mean2026)}/hari</span>
      </div>
    </div>

    <!-- KPI 4: Puncak Tertinggi Moda Aktif -->
    <div class="kpi-card p-4 rounded-xl bg-white dark:bg-slate-900 border border-gov-border dark:border-slate-800 shadow-xs flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <span class="text-[11px] font-bold text-gov-muted dark:text-slate-400 uppercase tracking-wider">Puncak Beban Proyeksi</span>
          <span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            Surge ${surgeRatio}&times;
          </span>
        </div>
        <div class="text-xl font-extrabold text-slate-900 dark:text-slate-100 num-tabular">
          ${peakDate.short} <span class="text-sm font-bold text-rose-600 dark:text-rose-400">(${peakRec.hari_posko})</span>
        </div>
      </div>
      <div class="pt-2 mt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex justify-between">
        <span>${peakRec.hari_pekan}:</span>
        <span class="font-bold text-gov-navy dark:text-sky-400 num-tabular">${formatNumber(peakRec.vol_2026)} ${unitShort}</span>
      </div>
    </div>
  `;
}

/**
 * Render Grafik Deret Waktu Interaktif (Plotly.js) — Mode Batang & Mode Garis
 */
function renderHarianPlotlyChart(records) {
  const chartEl = document.getElementById('harian-timeseries-chart');
  if (!chartEl || !records || records.length === 0) return;

  const isDark = document.documentElement.classList.contains('dark');
  const isBar = harianState.chartType === 'bar';

  // Sumbu X: Tanggal + Hari Posko (2 baris rapi, misal "24 Des<br>(H-1)")
  const xLabels = records.map(r => {
    const dt = getNataruDateInfo(r.hari_posko);
    return `${dt.short}<br>(${r.hari_posko})`;
  });
  const customHoverMeta = records.map(r => {
    const dt = getNataruDateInfo(r.hari_posko);
    const v25 = r.vol_2025 || 0;
    const v26 = r.vol_2026 || 0;
    const yoy = v25 > 0 ? ((v26 - v25) / v25 * 100) : 0;
    const yoyStr = (yoy >= 0 ? '+' : '') + yoy.toFixed(2).replace('.', ',') + '%';
    return [`${r.hari_pekan}, ${dt.full} (${r.hari_posko})`, yoyStr];
  });

  const v2024 = records.map(r => r.vol_2024);
  const v2025 = records.map(r => r.vol_2025);
  const v2026 = records.map(r => r.vol_2026);
  const mean2026 = v2026.reduce((a, b) => a + (b || 0), 0) / v2026.length;

  // Indeks puncak tertinggi Proyeksi 2026
  let peakIdx = 0;
  v2026.forEach((v, i) => {
    if ((v || 0) > (v2026[peakIdx] || 0)) peakIdx = i;
  });

  const idxNatal = records.findIndex(r => r.hari_posko === 'H');
  const idxTahunBaru = records.findIndex(r => r.hari_posko === 'H+7');

  const unitLabel = getActiveHarianUnit().long;

  // Palet lembut INA Digital Foundation (menyatu langsung dengan #003882 & #388AEB)
  const col2024 = isDark ? 'rgba(148, 163, 184, 0.50)' : '#CBD5E1'; // Soft Mist Slate
  const col2025 = isDark ? 'rgba(127, 179, 245, 0.72)' : '#8BBBF7'; // INA Soft Azure Tint
  const col2026 = isDark ? 'rgba(56, 138, 235, 0.92)'  : '#388AEB'; // INA Digital Azure
  const colPeak = isDark ? '#60A5FA'                   : '#003882'; // INA Digital Kemenhub Navy

  let traces = [];
  if (isBar) {
    // MODE GRAFIK BATANG LEMBUT & MEMBULAT (ROUNDED SOFT PALETTE)
    traces = [
      {
        x: xLabels,
        y: v2024,
        name: 'Realisasi 2024',
        type: 'bar',
        marker: { color: col2024, line: { width: 0 } },
        hovertemplate: '%{y:,.0f} ' + unitLabel + '<extra>Realisasi 2024</extra>'
      },
      {
        x: xLabels,
        y: v2025,
        name: 'Realisasi 2025 (Baseline)',
        type: 'bar',
        marker: { color: col2025, line: { width: 0 } },
        hovertemplate: '%{y:,.0f} ' + unitLabel + '<extra>Realisasi 2025</extra>'
      },
      {
        x: xLabels,
        y: v2026,
        customdata: customHoverMeta,
        name: 'Proyeksi 2026 (Damped HW)',
        type: 'bar',
        marker: {
          color: v2026.map((_, i) => i === peakIdx ? colPeak : col2026),
          line: { width: 0 }
        },
        hovertemplate: '<b>%{y:,.0f} ' + unitLabel + '</b> (%{customdata[1]} YoY)<extra>Proyeksi 2026</extra>'
      }
    ];
  } else {
    // MODE GRAFIK GARIS HALUS (SPLINE + SOFT BLUE AREA SHADING)
    traces = [
      {
        x: xLabels,
        y: v2024,
        name: 'Realisasi 2024',
        type: 'scatter',
        mode: 'lines+markers',
        line: { color: isDark ? '#64748B' : '#CBD5E1', width: 2, shape: 'spline', smoothing: 1.25 },
        marker: { size: 4.5, color: isDark ? '#64748B' : '#94A3B8' },
        hovertemplate: '%{y:,.0f} ' + unitLabel + '<extra>Realisasi 2024</extra>'
      },
      {
        x: xLabels,
        y: v2025,
        name: 'Realisasi 2025 (Baseline)',
        type: 'scatter',
        mode: 'lines+markers',
        line: { color: isDark ? '#7FB3F5' : '#8BBBF7', width: 2.6, shape: 'spline', smoothing: 1.25 },
        marker: { size: 5.5, color: isDark ? '#7FB3F5' : '#6DA7F2' },
        hovertemplate: '%{y:,.0f} ' + unitLabel + '<extra>Realisasi 2025</extra>'
      },
      {
        x: xLabels,
        y: v2026,
        customdata: customHoverMeta,
        name: 'Proyeksi 2026 (Damped HW)',
        type: 'scatter',
        mode: 'lines+markers',
        fill: 'tozeroy',
        fillcolor: isDark ? 'rgba(56, 138, 235, 0.12)' : 'rgba(56, 138, 235, 0.08)',
        line: { color: isDark ? '#388AEB' : '#003882', width: 3.2, shape: 'spline', smoothing: 1.25 },
        marker: {
          size: v2026.map((_, i) => i === peakIdx ? 9 : 5.5),
          color: v2026.map((_, i) => i === peakIdx ? '#E11D48' : (isDark ? '#60A5FA' : '#388AEB')),
          line: { color: isDark ? '#0F172A' : '#FFFFFF', width: 1.5 }
        },
        hovertemplate: '<b>%{y:,.0f} ' + unitLabel + '</b> (%{customdata[1]} YoY)<extra>Proyeksi 2026</extra>'
      }
    ];
  }

  // Trace garis rata-rata harian Proyeksi 2026 — masuk rapi ke Legend sehingga 100% tidak pernah menabrak batang/garis!
  const traceMean = {
    x: xLabels,
    y: xLabels.map(() => mean2026),
    name: `Rerata 2026 (${formatNumber(Math.round(mean2026))})`,
    type: 'scatter',
    mode: 'lines',
    line: {
      color: isDark ? 'rgba(148, 163, 184, 0.55)' : 'rgba(100, 116, 139, 0.45)',
      width: 1.4,
      dash: 'dot'
    },
    hoverinfo: 'skip'
  };
  traces.push(traceMean);

  const shapes = [];

  const peakAnnotation = isBar
    ? {
        // Mode Batang: panah tipis halus menunjuk tepat ke puncak batang Proyeksi 2026 (sisi kanan grup)
        x: xLabels[peakIdx],
        y: v2026[peakIdx],
        xshift: 12,
        text: `<b>Puncak (${records[peakIdx].hari_posko})</b>`,
        showarrow: true,
        arrowhead: 2,
        arrowsize: 0.7,
        arrowwidth: 1.3,
        arrowcolor: isDark ? '#60A5FA' : '#003882',
        ax: 0,
        ay: -24,
        font: { size: 10.5, color: isDark ? '#E2E8F0' : '#003882', family: 'Plus Jakarta Sans' }
      }
    : {
        // Mode Garis: teks bersih tanpa titik merah dobel (titik penanda sudah di atas kurva)
        x: xLabels[peakIdx],
        y: v2026[peakIdx],
        text: `<b>Puncak (${records[peakIdx].hari_posko})</b>`,
        showarrow: false,
        yshift: 16,
        font: { size: 10.5, color: isDark ? '#E2E8F0' : '#003882', family: 'Plus Jakarta Sans' }
      };

  const annotations = [peakAnnotation];

  if (idxNatal >= 0) {
    shapes.push({
      type: 'line',
      x0: xLabels[idxNatal],
      x1: xLabels[idxNatal],
      y0: 0,
      y1: 0.96,
      yref: 'paper',
      line: { color: 'rgba(244, 63, 94, 0.32)', width: 1.2, dash: 'dash' }
    });
    annotations.push({
      x: xLabels[idxNatal],
      y: 0.98,
      yref: 'paper',
      yanchor: 'bottom',
      text: 'Natal (25 Des)',
      showarrow: false,
      font: { size: 10, color: isDark ? '#FDA4AF' : '#E11D48', family: 'Plus Jakarta Sans', weight: '600' }
    });
  }

  if (idxTahunBaru >= 0) {
    shapes.push({
      type: 'line',
      x0: xLabels[idxTahunBaru],
      x1: xLabels[idxTahunBaru],
      y0: 0,
      y1: 0.96,
      yref: 'paper',
      line: { color: 'rgba(139, 92, 246, 0.32)', width: 1.2, dash: 'dash' }
    });
    annotations.push({
      x: xLabels[idxTahunBaru],
      y: 0.98,
      yref: 'paper',
      yanchor: 'bottom',
      text: 'Tahun Baru (1 Jan)',
      showarrow: false,
      font: { size: 10, color: isDark ? '#C4B5FD' : '#7C3AED', family: 'Plus Jakarta Sans', weight: '600' }
    });
  }

  // Hitung rentang Y pas & proporsional (~22% headroom di atas puncak — penuh tapi lega dari Legend)
  const allVals = [...v2024, ...v2025, ...v2026].filter(v => typeof v === 'number' && !isNaN(v));
  const maxVal = Math.max(...allVals, 1);
  const minVal = Math.min(...allVals, 0);
  const yRange = isBar
    ? [0, maxVal * 1.22]
    : [Math.max(0, minVal * 0.82), maxVal * 1.19];

  const layout = {
    barmode: 'group',
    bargap: 0.28,
    bargroupgap: 0.14,
    barcornerradius: 5,
    hovermode: 'x unified',
    hoverlabel: {
      bgcolor: isDark ? '#1E293B' : '#FFFFFF',
      bordercolor: isDark ? '#334155' : '#E2E8F0',
      font: { family: 'Plus Jakarta Sans', size: 11, color: isDark ? '#F8FAFC' : '#0F172A' }
    },
    legend: {
      orientation: 'h',
      x: 0.5,
      xanchor: 'center',
      y: 1.16,
      font: { family: 'Plus Jakarta Sans', size: 11, color: isDark ? '#E2E8F0' : '#334155' }
    },
    xaxis: {
      type: 'category',
      tickmode: 'array',
      tickvals: xLabels,
      ticktext: xLabels,
      showgrid: false,
      linecolor: isDark ? '#334155' : '#E2E8F0',
      tickfont: { family: 'Plus Jakarta Sans', size: 9.5, color: isDark ? '#94A3B8' : '#64748B' }
    },
    yaxis: {
      range: yRange,
      showgrid: true,
      gridcolor: isDark ? 'rgba(255, 255, 255, 0.06)' : '#F1F5F9',
      linecolor: 'transparent',
      tickformat: ',.0f',
      tickfont: { family: 'Plus Jakarta Sans', size: 10, color: isDark ? '#94A3B8' : '#94A3B8' },
      title: {
        text: `Volume (${unitLabel}/hari)`,
        standoff: 16,
        font: { size: 10.5, family: 'Plus Jakarta Sans', color: isDark ? '#94A3B8' : '#64748B' }
      }
    },
    shapes: shapes,
    annotations: annotations,
    margin: { t: 62, b: 52, l: 88, r: 22 },
    height: 415,
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent'
  };

  const config = {
    responsive: true,
    displayModeBar: false
  };

  Plotly.newPlot(chartEl, traces, layout, config);
}

/**
 * Render Tabel Data Harian 18 Hari (Dengan Tanggal Lengkap & Highlight Puncak Dinamis)
 */
function renderHarianTable(records) {
  const tbody = document.getElementById('harian-table-body');
  const badgeTitle = document.getElementById('harian-table-title');
  if (!tbody || !records) return;

  if (badgeTitle) {
    const unitLabel = harianState.metric === 'penumpang' ? 'Penumpang' : 'Sarana / Kendaraan';
    badgeTitle.innerText = `Data Rinci Deret Waktu: ${getActiveHarianLabel()} (${unitLabel})`;
  }

  // Temukan hari puncak tertinggi moda aktif
  let maxVol26 = 0;
  records.forEach(r => { if ((r.vol_2026 || 0) > maxVol26) maxVol26 = r.vol_2026; });

  tbody.innerHTML = records.map(r => {
    const vol25 = r.vol_2025 || 0;
    const vol26 = r.vol_2026 || 0;
    const diff = vol26 - vol25;
    const pct = vol25 > 0 ? (diff / vol25) * 100 : 0;
    const dt = getNataruDateInfo(r.hari_posko);
    const isTopPeak = vol26 === maxVol26 && maxVol26 > 0;
    const isSecondaryPeak = harianState.mode === 'TOTAL SELURUH MODA' && harianState.metric === 'penumpang' && r.hari_posko === 'H+9';
    const isPeak = isTopPeak || isSecondaryPeak;
    const isWeekend = r.hari_pekan === 'Sabtu' || r.hari_pekan === 'Minggu';

    return `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border-b border-slate-100 dark:border-slate-800 ${isPeak ? 'bg-amber-50/40 dark:bg-amber-950/20' : ''}">
        <td class="py-2.5 px-3">
          <div class="flex items-center gap-2">
            <span class="font-extrabold ${isPeak ? 'text-amber-800 dark:text-amber-300' : 'text-slate-800 dark:text-slate-100'} num-tabular text-xs">
              ${r.hari_posko}
            </span>
            ${isTopPeak ? '<span class="px-1.5 py-0.2 text-[9px] font-bold bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 rounded">TERTINGGI</span>' : (isSecondaryPeak ? '<span class="px-1.5 py-0.2 text-[9px] font-bold bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 rounded">PUNCAK BALIK</span>' : '')}
          </div>
        </td>
        <td class="py-2.5 px-3 text-xs whitespace-nowrap">
          <span class="font-semibold ${isWeekend ? 'text-rose-600 dark:text-rose-400' : 'text-slate-700 dark:text-slate-200'}">${r.hari_pekan}</span>,
          <span class="text-slate-500 dark:text-slate-400">${dt.full}</span>
        </td>
        <td class="py-2.5 px-3 text-right num-tabular text-slate-500 dark:text-slate-400 text-xs">${formatNumber(r.vol_2024)}</td>
        <td class="py-2.5 px-3 text-right num-tabular text-slate-700 dark:text-slate-300 font-medium text-xs">${formatNumber(r.vol_2025)}</td>
        <td class="py-2.5 px-3 text-right num-tabular text-gov-navy dark:text-sky-300 font-bold text-xs">${formatNumber(r.vol_2026)}</td>
        <td class="py-2.5 px-3 text-right num-tabular text-xs font-semibold ${pct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}">
          ${formatPercent(pct)}
        </td>
        <td class="py-2.5 px-3 text-right num-tabular text-xs ${diff >= 0 ? 'text-slate-800 dark:text-slate-200' : 'text-rose-700 dark:text-rose-400'}">
          ${diff >= 0 ? '+' : ''}${formatNumber(diff)}
        </td>
      </tr>
    `;
  }).join('');
}

/**
 * Ekspor Data Harian Aktif ke Berkas CSV
 */
function exportHarianCSV() {
  const data = window.DSS_STATE.data;
  if (!data) return;

  const records = getActiveHarianRecords(data);
  if (records.length === 0) return;

  const header = ['Hari_Operasional', 'Tanggal', 'Hari_Pekan', 'Volume_2024', 'Volume_2025', 'Proyeksi_2026', 'Pertumbuhan_Pct', 'Selisih_Volume'];
  const rows = records.map(r => {
    const dt = getNataruDateInfo(r.hari_posko);
    const vol25 = r.vol_2025 || 0;
    const vol26 = r.vol_2026 || 0;
    const diff = vol26 - vol25;
    const pct = vol25 > 0 ? ((diff / vol25) * 100).toFixed(2) : '0';
    return [
      r.hari_posko,
      `"${dt.full}"`,
      `"${r.hari_pekan}"`,
      r.vol_2024 || 0,
      vol25,
      vol26,
      pct,
      diff
    ].join(',');
  });

  const csvContent = '\uFEFF' + [header.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  const sanitizedMode = harianState.mode.replace(/\s+/g, '_').toLowerCase();
  link.setAttribute('href', url);
  link.setAttribute('download', `nataru_2026_harian_${harianState.metric}_${sanitizedMode}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
