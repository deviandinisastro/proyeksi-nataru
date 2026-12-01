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
      harianState.mode = 'TOTAL SELURUH MODA';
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
 * Isi Dropdown Pilihan Moda Sesuai Metrik Aktif
 */
function populateModeDropdown() {
  const data = window.DSS_STATE.data;
  const select = document.getElementById('select-harian-moda');
  if (!select || !data) return;

  const dataset = harianState.metric === 'penumpang' ? data.harian_penumpang : data.harian_sarana;
  const availableModes = Object.keys(dataset.data);

  // Pastikan TOTAL SELURUH MODA di urutan pertama
  const sortedModes = availableModes.sort((a, b) => {
    if (a.includes('TOTAL')) return -1;
    if (b.includes('TOTAL')) return 1;
    return a.localeCompare(b);
  });

  select.innerHTML = sortedModes.map(m => `
    <option value="${m}" ${m === harianState.mode ? 'selected' : ''}>
      ${m === 'TOTAL SELURUH MODA' ? '📊 TOTAL SELURUH MODA (Agregat)' : m}
    </option>
  `).join('');
}

/**
 * Refresh KPI Dinamis, Grafik Plotly, dan Tabel Harian
 */
function updateHarianView() {
  const data = window.DSS_STATE.data;
  if (!data) return;

  const dataset = harianState.metric === 'penumpang' ? data.harian_penumpang : data.harian_sarana;
  const records = dataset.data[harianState.mode] || [];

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

  const unitShort = harianState.metric === 'penumpang' ? 'orang' : 'unit';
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
    <div class="kpi-card p-4 rounded-xl bg-blue-50/40 dark:bg-blue-950/20 border border-blue-200/70 dark:border-blue-800/50 shadow-xs flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <span class="text-[11px] font-bold text-gov-navy dark:text-sky-300 uppercase tracking-wider">Proyeksi 2026/2027</span>
          <span class="px-1.5 py-0.5 rounded text-[10px] font-bold ${yoyPct >= 0 ? 'bg-emerald-50 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800' : 'bg-rose-50 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800'}">
            ${formatPercent(yoyPct)} YoY
          </span>
        </div>
        <div class="text-xl font-extrabold text-blue-700 dark:text-sky-400 num-tabular">
          ${formatNumber(tot2026)}
          <span class="text-[11px] font-normal text-blue-500/80 dark:text-sky-300/70">${unitShort}</span>
        </div>
      </div>
      <div class="pt-2 mt-2 border-t border-blue-200/50 dark:border-blue-800/40 text-[11px] text-slate-600 dark:text-slate-300 flex justify-between">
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

  const unitLabel = harianState.metric === 'penumpang' ? 'orang' : 'unit';

  // Palet lembut, modern, & harmonis (nyaman di mata pada Light & Dark Mode)
  const col2024 = isDark ? 'rgba(148, 163, 184, 0.55)' : '#CBD5E1';
  const col2025 = isDark ? 'rgba(96, 165, 250, 0.72)'  : '#93C5FD';
  const col2026 = isDark ? 'rgba(56, 189, 248, 0.92)'  : '#3B82F6';
  const colPeak = isDark ? '#38BDF8'                   : '#1D4ED8';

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
        line: { color: isDark ? '#60A5FA' : '#93C5FD', width: 2.6, shape: 'spline', smoothing: 1.25 },
        marker: { size: 5.5, color: isDark ? '#60A5FA' : '#60A5FA' },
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
        fillcolor: isDark ? 'rgba(56, 189, 248, 0.10)' : 'rgba(59, 130, 246, 0.08)',
        line: { color: isDark ? '#38BDF8' : '#2563EB', width: 3.2, shape: 'spline', smoothing: 1.25 },
        marker: {
          size: v2026.map((_, i) => i === peakIdx ? 9 : 5.5),
          color: v2026.map((_, i) => i === peakIdx ? '#F43F5E' : (isDark ? '#38BDF8' : '#2563EB')),
          line: { color: isDark ? '#0F172A' : '#FFFFFF', width: 1.5 }
        },
        hovertemplate: '<b>%{y:,.0f} ' + unitLabel + '</b> (%{customdata[1]} YoY)<extra>Proyeksi 2026</extra>'
      }
    ];
  }

  // Garis Rata-Rata Proyeksi 2026 yang lembut & halus
  const shapes = [
    {
      type: 'line',
      x0: 0,
      x1: 1,
      xref: 'paper',
      y0: mean2026,
      y1: mean2026,
      line: { color: isDark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(100, 116, 139, 0.35)', width: 1.2, dash: 'dot' }
    }
  ];

  const annotations = [
    // Label Puncak Minimalis & Halus (Tanpa kotak tajam atau panah kaku)
    {
      x: xLabels[peakIdx],
      y: v2026[peakIdx],
      text: `<span style="color:#F43F5E;">&#9679;</span> <b>Puncak (${records[peakIdx].hari_posko})</b>`,
      showarrow: false,
      yshift: 16,
      font: { size: 10.5, color: isDark ? '#E2E8F0' : '#1E3A8A', family: 'Plus Jakarta Sans' }
    },
    // Label Rata-Rata Harian Halus di Kiri Atas Garis (tidak bertabrakan dengan batang kanan)
    {
      x: 0.005,
      xref: 'paper',
      xanchor: 'left',
      y: mean2026,
      text: `Rerata 2026: ${formatNumber(Math.round(mean2026))}`,
      showarrow: false,
      yshift: 10,
      font: { size: 9.5, color: isDark ? '#94A3B8' : '#64748B', family: 'Plus Jakarta Sans' }
    }
  ];

  if (idxNatal >= 0) {
    shapes.push({
      type: 'line',
      x0: xLabels[idxNatal],
      x1: xLabels[idxNatal],
      y0: 0,
      y1: 1,
      yref: 'paper',
      line: { color: 'rgba(244, 63, 94, 0.35)', width: 1.2, dash: 'dash' }
    });
    annotations.push({
      x: xLabels[idxNatal],
      y: 1,
      yref: 'paper',
      text: 'Natal (25 Des)',
      showarrow: false,
      font: { size: 10, color: isDark ? '#FDA4AF' : '#E11D48', family: 'Plus Jakarta Sans', weight: '600' },
      yshift: 12
    });
  }

  if (idxTahunBaru >= 0) {
    shapes.push({
      type: 'line',
      x0: xLabels[idxTahunBaru],
      x1: xLabels[idxTahunBaru],
      y0: 0,
      y1: 1,
      yref: 'paper',
      line: { color: 'rgba(139, 92, 246, 0.35)', width: 1.2, dash: 'dash' }
    });
    annotations.push({
      x: xLabels[idxTahunBaru],
      y: 1,
      yref: 'paper',
      text: 'Tahun Baru (1 Jan)',
      showarrow: false,
      font: { size: 10, color: isDark ? '#C4B5FD' : '#7C3AED', family: 'Plus Jakarta Sans', weight: '600' },
      yshift: 12
    });
  }

  // Hitung rentang Y agar label "Puncak" bernapas lega di atas
  const allVals = [...v2024, ...v2025, ...v2026].filter(v => typeof v === 'number' && !isNaN(v));
  const maxVal = Math.max(...allVals, 1);
  const minVal = Math.min(...allVals, 0);
  const yRange = isBar
    ? [0, maxVal * 1.18]
    : [Math.max(0, minVal * 0.88), maxVal * 1.15];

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
      y: 1.15,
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
    margin: { t: 54, b: 52, l: 88, r: 22 },
    height: 410,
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
    badgeTitle.innerText = `Data Rinci Deret Waktu: ${harianState.mode} (${unitLabel})`;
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

  const dataset = harianState.metric === 'penumpang' ? data.harian_penumpang : data.harian_sarana;
  const records = dataset.data[harianState.mode] || [];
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
