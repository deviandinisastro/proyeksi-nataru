/**
 * ==============================================================================
 * EXECUTIVE.JS: MODUL 1 - IKHTISAR POSKO & PEMANTAUAN PUNCAK NATARU
 * Sistem Penunjang Keputusan (DSS) Nataru 2026/2027 - Pusdatin Kemenhub
 * Standar: INA Digital Foundation Colors
 * ==============================================================================
 */

let executiveRendered = false;

// Palet Analogous INA Digital (5 Gradasi Lembut Biru–Azure–Cerulean–Teal–Ice, 100% Harmonis & Sejuk di Mata)
const INA_MODA_COLORS = {
  'Angkutan Udara': '#1A56A8',               // INA Soft Navy (Terbesar #1)
  'Kereta Api': '#388AEB',                   // INA Digital Azure (#2)
  'Angkutan Penyeberangan (SDP)': '#52B2CF', // Soft Cerulean Aqua (#3)
  'Angkutan SDP': '#52B2CF',
  'Angkutan Jalan': '#5EBA9F',               // Soft Seafoam Teal (#4)
  'Angkutan Laut': '#9CC2EB'                 // Soft Ice Periwinkle (#5)
};

function renderExecutiveModule() {
  const data = window.DSS_STATE.data;
  if (!data) return;

  // Render komponen utama
  renderKPISection(data.kpi_summary);
  renderModaShareSection(data.makro_penumpang, data.makro_sarana);
  renderEarlyWarningSection(data.early_warning_calendar);
  renderCriticalInfrastructureSection(data.titik_kritis_tol, data.titik_kritis_asdp);

  // Resize Plotly chart jika tab dibuka ulang atau ukuran berubah
  setTimeout(() => {
    const donutEl = document.getElementById('chart-moda-share');
    if (donutEl && window.Plotly) {
      Plotly.Plots.resize(donutEl);
    }
  }, 50);

  // Refresh Lucide icons di elemen baru
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  executiveRendered = true;

  // Sinkronisasi tinggi tabel kalender agar sejajar presisi dengan TOTAL KESELURUHAN
  syncCalendarTableHeight();
  requestAnimationFrame(syncCalendarTableHeight);
  setTimeout(syncCalendarTableHeight, 150);
  setTimeout(syncCalendarTableHeight, 500);
}

/**
 * 1. Render 4 Kartu KPI Eksekutif Utama (Menggunakan Font Tabular Modern)
 */
function renderKPISection(kpi) {
  const container = document.getElementById('executive-kpi-cards');
  if (!container || !kpi) return;

  container.innerHTML = `
    <!-- KPI 1: Total Proyeksi Penumpang -->
    <div class="kpi-card bg-white dark:bg-slate-900 p-5 rounded-xl border border-gov-border dark:border-slate-800 shadow-xs flex flex-col justify-between">
      <div>
        <div class="flex items-start justify-between gap-2 mb-2 min-h-[36px]">
          <span class="text-xs font-semibold text-gov-muted dark:text-slate-400 uppercase tracking-wider leading-tight">Total Proyeksi<br>Penumpang</span>
          <span class="whitespace-nowrap shrink-0 px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            ${formatPercent(kpi.pertumbuhan_penumpang_pct)} YoY
          </span>
        </div>
        <div class="text-2xl font-extrabold text-gov-navy dark:text-sky-300 num-tabular mb-1">
          ${formatNumber(kpi.total_penumpang_2026)}
          <span class="text-xs font-normal text-gov-muted dark:text-slate-400">orang</span>
        </div>
      </div>
      <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-gov-muted dark:text-slate-400">
        <span>Realisasi Baseline 2025:</span>
        <span class="font-semibold text-slate-700 dark:text-slate-300 num-tabular">${formatNumber(kpi.total_penumpang_2025)} orang</span>
      </div>
    </div>

    <!-- KPI 2: Puncak Arus Mudik -->
    <div class="kpi-card bg-white dark:bg-slate-900 p-5 rounded-xl border border-gov-border dark:border-slate-800 shadow-xs flex flex-col justify-between">
      <div>
        <div class="flex items-start justify-between gap-2 mb-2 min-h-[36px]">
          <span class="text-xs font-semibold text-gov-muted dark:text-slate-400 uppercase tracking-wider leading-tight">Proyeksi Puncak<br>Mudik</span>
          <span class="whitespace-nowrap shrink-0 px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            Siaga Puncak 1
          </span>
        </div>
        <div class="text-2xl font-extrabold text-slate-900 dark:text-slate-100 num-tabular mb-1">
          ${kpi.puncak_mudik_hari}
        </div>
      </div>
      <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-gov-muted dark:text-slate-400">
        <span>Beban Puncak Proyeksi:</span>
        <span class="font-bold text-gov-navy dark:text-sky-400 num-tabular">${formatNumber(kpi.puncak_mudik_vol)} orang/hari</span>
      </div>
    </div>

    <!-- KPI 3: Puncak Arus Balik -->
    <div class="kpi-card bg-white dark:bg-slate-900 p-5 rounded-xl border border-gov-border dark:border-slate-800 shadow-xs flex flex-col justify-between">
      <div>
        <div class="flex items-start justify-between gap-2 mb-2 min-h-[36px]">
          <span class="text-xs font-semibold text-gov-muted dark:text-slate-400 uppercase tracking-wider leading-tight">Proyeksi Puncak<br>Balik</span>
          <span class="whitespace-nowrap shrink-0 px-2 py-0.5 rounded text-[11px] font-bold bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            Siaga Puncak 2
          </span>
        </div>
        <div class="text-2xl font-extrabold text-slate-900 dark:text-slate-100 num-tabular mb-1">
          ${kpi.puncak_balik_hari}
        </div>
      </div>
      <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-gov-muted dark:text-slate-400">
        <span>Beban Puncak Proyeksi:</span>
        <span class="font-bold text-gov-navy dark:text-sky-400 num-tabular">${formatNumber(kpi.puncak_balik_vol)} orang/hari</span>
      </div>
    </div>

    <!-- KPI 4: Moda Tertinggi & Total Sarana -->
    <div class="kpi-card bg-white dark:bg-slate-900 p-5 rounded-xl border border-gov-border dark:border-slate-800 shadow-xs flex flex-col justify-between">
      <div>
        <div class="flex items-start justify-between gap-2 mb-2 min-h-[36px]">
          <span class="text-xs font-semibold text-gov-muted dark:text-slate-400 uppercase tracking-wider leading-tight">Proyeksi Laju<br>Tertinggi</span>
          <span class="whitespace-nowrap shrink-0 px-2 py-0.5 rounded text-[11px] font-bold bg-gov-azure_light dark:bg-blue-900/30 text-gov-azure dark:text-sky-300 border border-blue-200 dark:border-blue-800">
            ${formatPercent(kpi.moda_tertinggi_pct)} YoY
          </span>
        </div>
        <div class="text-2xl font-extrabold text-slate-900 dark:text-slate-100 truncate mb-1">
          ${kpi.moda_tertinggi_nama}
        </div>
      </div>
      <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-gov-muted dark:text-slate-400">
        <span>Total Proyeksi Sarana (7 Moda):</span>
        <span class="font-bold text-slate-800 dark:text-slate-200 num-tabular">${formatNumber(kpi.total_sarana_2026)} unit</span>
      </div>
    </div>
  `;
}

/**
 * 2. Render Donut Chart Pangsa Moda Penumpang & Tabel Ringkasan
 * (Sesuai Pedoman Visual INA Digital: 2D Donut Chart Bersih & Presisi)
 */
function renderModaShareSection(makroList, makroSaranaList = []) {
  const chartEl = document.getElementById('chart-moda-share');
  const tableEl = document.getElementById('table-moda-share');
  if (!chartEl || !makroList) return;

  // Urutkan 5 moda dari volume proyeksi terbesar ke terkecil (Udara -> KA -> ASDP -> Jalan -> Laut)
  const sortedMakro = [...makroList].sort((a, b) => (b.proyeksi_2026 || 0) - (a.proyeksi_2026 || 0));

  // Pemetaan Estimasi Sarana Operasi 5 Moda Angkutan Umum dari makro_sarana JSON
  const SARANA_UNITS = {
    'Angkutan Udara': 'flight',
    'Kereta Api': 'KA',
    'Angkutan SDP': 'trip',
    'Angkutan Jalan': 'bus',
    'Angkutan Laut': 'kapal'
  };
  const saranaByModa = {};
  (makroSaranaList || []).forEach(s => {
    saranaByModa[s.moda] = s.proyeksi_2026 || 0;
  });

  const isDark = document.documentElement.classList.contains('dark');
  const labels = sortedMakro.map(m => m.label);
  const values = sortedMakro.map(m => m.proyeksi_2026);
  const colors = sortedMakro.map(m => INA_MODA_COLORS[m.label] || INA_MODA_COLORS[m.moda] || m.color);

  const totalProyeksi = values.reduce((a, b) => a + (b || 0), 0);
  const totalJtStr = (totalProyeksi / 1e6).toFixed(2).replace('.', ',') + ' Jt';
  // Kontras teks lembut di tiap slice (gelap pada slice biru es terang, putih pada slice medium/dalam)
  const sliceTextColors = colors.map(c => c === '#9CC2EB' ? '#0F294A' : '#FFFFFF');

  // Plotly 2D Donut Chart Modern, Ramping, Lembut & Berkelas (INA Digital Style)
  const plotData = [{
    values: values,
    labels: labels,
    type: 'pie',
    hole: 0.63,
    sort: false,
    direction: 'clockwise',
    rotation: 0,
    marker: {
      colors: colors,
      line: { color: isDark ? '#0F172A' : '#FFFFFF', width: 3 }
    },
    textinfo: 'percent',
    textposition: 'inside',
    insidetextorientation: 'horizontal',
    insidetextfont: { color: sliceTextColors, size: 10.5, family: 'Plus Jakarta Sans', weight: '600' },
    hoverinfo: 'label+value+percent',
    hovertemplate: '<b>%{label}</b><br>Proyeksi: %{value:,.0f} orang<br>Pangsa: %{percent}<extra></extra>'
  }];

  const layout = {
    showlegend: false,
    margin: { t: 12, b: 12, l: 12, r: 12 },
    height: 260,
    paper_bgcolor: 'transparent',
    plot_bgcolor: 'transparent',
    annotations: [
      {
        text: `<b style="font-size:20px;color:${isDark ? '#E2E8F0' : '#003882'}">${totalJtStr}</b><br><span style="font-size:10.5px;color:${isDark ? '#94A3B8' : '#64748B'}">Total Penumpang</span>`,
        x: 0.5,
        y: 0.5,
        xref: 'paper',
        yref: 'paper',
        showarrow: false,
        align: 'center',
        font: { family: 'Plus Jakarta Sans' }
      }
    ],
    hoverlabel: {
      bgcolor: isDark ? '#1E293B' : '#FFFFFF',
      bordercolor: isDark ? '#334155' : '#E2E8F0',
      font: { family: 'Plus Jakarta Sans', size: 11, color: isDark ? '#F8FAFC' : '#0F172A' }
    }
  };

  const config = {
    responsive: true,
    displayModeBar: false
  };

  Plotly.newPlot(chartEl, plotData, layout, config).then(() => {
    syncCalendarTableHeight();
  });

  // Tabel Rincian Pangsa Moda & Estimasi Sarana Operasi
  if (tableEl) {
    const COMPACT_MODA_LABELS = {
      'Angkutan Udara': 'Angkutan Udara',
      'Kereta Api': 'Kereta Api',
      'Angkutan SDP': 'Penyeberangan (ASDP)',
      'Angkutan Jalan': 'Angkutan Jalan',
      'Angkutan Laut': 'Angkutan Laut'
    };
    let totalSarana5Moda = 0;
    const rowsHtml = sortedMakro.map(m => {
      const modeColor = INA_MODA_COLORS[m.label] || INA_MODA_COLORS[m.moda] || m.color;
      const displayLabel = COMPACT_MODA_LABELS[m.moda] || m.label;
      const saranaVol = saranaByModa[m.moda] || 0;
      const saranaUnit = SARANA_UNITS[m.moda] || 'unit';
      totalSarana5Moda += saranaVol;
      return `
        <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition-colors border-b border-slate-100 dark:border-slate-800 last:border-b-0">
          <td class="py-2.5 px-2">
            <div class="flex items-center gap-2">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${modeColor}"></span>
              <span class="font-semibold text-slate-800 dark:text-slate-100 leading-tight">${displayLabel}</span>
            </div>
          </td>
          <td class="py-2.5 px-2 text-right num-tabular text-slate-600 dark:text-slate-300 font-medium whitespace-nowrap">${formatNumber(m.realisasi_2025)}</td>
          <td class="py-2.5 px-2 text-right num-tabular text-gov-navy dark:text-sky-300 font-bold whitespace-nowrap">${formatNumber(m.proyeksi_2026)}</td>
          <td class="py-2.5 px-2 text-right num-tabular font-semibold whitespace-nowrap ${m.pertumbuhan_pct >= 5 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300'}">
            ${formatPercent(m.pertumbuhan_pct)}
          </td>
          <td class="py-2.5 px-2 text-right num-tabular font-bold text-gov-azure dark:text-sky-400 whitespace-nowrap">${m.porsi_share_pct.toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%</td>
          <td class="py-2.5 px-2 text-right num-tabular font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
            ${formatNumber(saranaVol)} <span class="text-[11px] font-normal text-slate-500 dark:text-slate-400">${saranaUnit}</span>
          </td>
        </tr>
      `;
    }).join('');

    // Baris Total Keseluruhan (Menghubungkan langsung dengan KPI Card di atas, Responsif Mode Terang & Gelap)
    const total2025 = sortedMakro.reduce((acc, m) => acc + (m.realisasi_2025 || 0), 0);
    const total2026 = sortedMakro.reduce((acc, m) => acc + (m.proyeksi_2026 || 0), 0);
    const totalGrowth = total2025 > 0 ? ((total2026 - total2025) / total2025) * 100 : 0;

    const rowBg = isDark ? 'rgba(30, 41, 59, 0.75)' : '#F8FAFC';
    const rowBorder = isDark ? '#334155' : '#CBD5E1';
    const textLabel = isDark ? '#F8FAFC' : '#0F172A';
    const textRealisasi = isDark ? '#CBD5E1' : '#475569';
    const textProyeksi = isDark ? '#38BDF8' : '#003882';
    const textGrowth = totalGrowth >= 0 ? (isDark ? '#34D399' : '#047857') : (isDark ? '#F87171' : '#B91C1C');
    const textShare = isDark ? '#60A5FA' : '#0284C7';
    const textSarana = isDark ? '#E2E8F0' : '#1E293B';

    const totalRowHtml = `
      <tr class="font-bold border-t-2 transition-colors" style="background-color: ${rowBg} !important; border-top: 2px solid ${rowBorder} !important;">
        <td class="py-2.5 px-2 uppercase tracking-wide text-[11px] font-extrabold whitespace-nowrap" style="color: ${textLabel} !important;">TOTAL 5 MODA</td>
        <td class="py-2.5 px-2 text-right num-tabular font-bold whitespace-nowrap" style="color: ${textRealisasi} !important;">${formatNumber(total2025)}</td>
        <td class="py-2.5 px-2 text-right num-tabular font-black whitespace-nowrap" style="color: ${textProyeksi} !important;">${formatNumber(total2026)}</td>
        <td class="py-2.5 px-2 text-right num-tabular font-bold whitespace-nowrap" style="color: ${textGrowth} !important;">${formatPercent(totalGrowth)}</td>
        <td class="py-2.5 px-2 text-right num-tabular font-extrabold whitespace-nowrap" style="color: ${textShare} !important;">100,00%</td>
        <td class="py-2.5 px-2 text-right num-tabular font-extrabold whitespace-nowrap" style="color: ${textSarana} !important;">${formatNumber(totalSarana5Moda)} <span class="text-[11px] font-semibold">unit</span></td>
      </tr>
    `;

    tableEl.innerHTML = rowsHtml + totalRowHtml;
  }
}

/**
 * 3. Render Kalender Kesiagaan Operasional Posko (18 Hari) + Filter Interaktif
 */
let ewActiveFilter = 'ALL'; // 'ALL' | 'NORMAL' | 'WASPADA' | 'SIAGA'
let ewCalendarCache = [];
let ewFilterBound = false;

function getEarlyWarningCategory(item) {
  const s = (item.status_kesiagaan || '').toUpperCase();
  if (s.includes('MERAH') || s.includes('KRITIS') || s.includes('PUNCAK')) return 'SIAGA';
  if (s.includes('KUNING') || s.includes('PADAT') || s.includes('WASPADA')) return 'WASPADA';
  return 'NORMAL';
}

function updateEarlyWarningFilterStyles() {
  const buttons = document.querySelectorAll('#ew-status-filter-bar .ew-filter-btn');
  buttons.forEach(btn => {
    const key = btn.getAttribute('data-ew-filter');
    const isActive = key === ewActiveFilter;
    // Reset base classes
    btn.className = 'ew-filter-btn px-2.5 py-1 rounded-md text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ';
    if (key === 'ALL') {
      btn.className += isActive
        ? 'font-bold bg-gov-navy text-white shadow-2xs border border-gov-navy'
        : 'font-semibold bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800';
    } else if (key === 'NORMAL') {
      btn.className += isActive
        ? 'font-bold bg-emerald-600 text-white shadow-2xs border border-emerald-600 ring-2 ring-emerald-200 dark:ring-emerald-900'
        : 'font-semibold bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 hover:bg-emerald-50 dark:hover:bg-emerald-950/40';
    } else if (key === 'WASPADA') {
      btn.className += isActive
        ? 'font-bold bg-amber-500 text-white shadow-2xs border border-amber-500 ring-2 ring-amber-200 dark:ring-amber-900'
        : 'font-semibold bg-white dark:bg-slate-900 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/80 hover:bg-amber-50 dark:hover:bg-amber-950/40';
    } else if (key === 'SIAGA') {
      btn.className += isActive
        ? 'font-bold bg-rose-600 text-white shadow-2xs border border-rose-600 ring-2 ring-rose-200 dark:ring-rose-900'
        : 'font-semibold bg-white dark:bg-slate-900 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/80 hover:bg-rose-50 dark:hover:bg-rose-950/40';
    }
    // Sesuaikan warna titik indikator agar tetap kontras saat tombol aktif
    const dot = btn.querySelector('span.rounded-full.w-2');
    if (dot) {
      if (isActive) {
        dot.className = 'w-2 h-2 rounded-full bg-white';
      } else {
        const dotColor = key === 'NORMAL' ? 'bg-emerald-500' : (key === 'WASPADA' ? 'bg-amber-500' : 'bg-rose-500');
        dot.className = `w-2 h-2 rounded-full ${dotColor}`;
      }
    }
  });
}

function bindEarlyWarningFilters() {
  if (ewFilterBound) return;
  const bar = document.getElementById('ew-status-filter-bar');
  if (!bar) return;

  bar.addEventListener('click', (e) => {
    const btn = e.target.closest('.ew-filter-btn');
    if (!btn) return;
    const clickedKey = btn.getAttribute('data-ew-filter');
    // Klik status yang sama lagi akan otomatis reset ke Semua (18 Hari)
    if (clickedKey !== 'ALL' && ewActiveFilter === clickedKey) {
      ewActiveFilter = 'ALL';
    } else {
      ewActiveFilter = clickedKey;
    }
    updateEarlyWarningFilterStyles();
    renderEarlyWarningRows();
  });
  ewFilterBound = true;
}

function renderEarlyWarningRows() {
  const container = document.getElementById('executive-early-warning-table');
  if (!container || !ewCalendarCache) return;

  const filtered = ewActiveFilter === 'ALL'
    ? ewCalendarCache
    : ewCalendarCache.filter(item => getEarlyWarningCategory(item) === ewActiveFilter);

  const rows = filtered.map((item) => {
    const cat = getEarlyWarningCategory(item);
    const isSiaga = cat === 'SIAGA';
    const isWaspada = cat === 'WASPADA';

    let badgeClass = 'badge-normal';
    let statusLabel = 'Lancar / Normal';
    let pulseHtml = '';

    if (isSiaga) {
      badgeClass = 'badge-siaga';
      statusLabel = 'Siaga Puncak';
      pulseHtml = '<span class="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0 mr-1.5"></span>';
    } else if (isWaspada) {
      badgeClass = 'badge-waspada';
      statusLabel = 'Waspada Antrean';
      pulseHtml = '<span class="w-2 h-2 rounded-full bg-amber-500 shrink-0 mr-1.5"></span>';
    } else {
      pulseHtml = '<span class="w-2 h-2 rounded-full bg-emerald-500 shrink-0 mr-1.5"></span>';
    }

    const isPeakHighlight = item.hari_posko === 'H-1' || item.hari_posko === 'H+9';
    const ewDateMap = {
      'H-7': '18 Des', 'H-6': '19 Des', 'H-5': '20 Des', 'H-4': '21 Des',
      'H-3': '22 Des', 'H-2': '23 Des', 'H-1': '24 Des', 'H': '25 Des',
      'H+1': '26 Des', 'H+2': '27 Des', 'H+3': '28 Des', 'H+4': '29 Des',
      'H+5': '30 Des', 'H+6': '31 Des', 'H+7': '1 Jan', 'H+8': '2 Jan',
      'H+9': '3 Jan', 'H+10': '4 Jan'
    };
    const dateLabel = ewDateMap[item.hari_posko] || '';

    return `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors border-b border-slate-100 dark:border-slate-800 ${isPeakHighlight ? 'bg-amber-50/40 dark:bg-amber-950/20' : ''}">
        <td class="py-2.5 px-3 whitespace-nowrap">
          <div class="flex items-center gap-2">
            <span class="font-extrabold ${isPeakHighlight ? 'text-amber-800 dark:text-amber-300' : 'text-slate-800 dark:text-slate-100'} num-tabular text-xs">
              ${item.hari_posko}
            </span>
            ${isPeakHighlight ? '<span class="px-1.5 py-0.2 text-[9px] font-bold bg-amber-200 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 rounded">PUNCAK</span>' : ''}
          </div>
        </td>
        <td class="py-2.5 px-3 text-slate-700 dark:text-slate-300 whitespace-nowrap text-xs">
          <span class="font-semibold">${dateLabel}</span> <span class="text-slate-500 dark:text-slate-400">(${item.hari_pekan})</span>
        </td>
        <td class="py-2.5 px-3 text-right num-tabular font-bold text-gov-navy dark:text-sky-300 text-xs">
          ${formatNumber(item.proyeksi_total_penumpang)}
        </td>
        <td class="py-2.5 px-3 whitespace-nowrap">
          <div class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${badgeClass}">
            ${pulseHtml}
            <span>${statusLabel}</span>
          </div>
        </td>
        <td class="py-2.5 px-3 text-slate-600 dark:text-slate-400 text-xs leading-snug">
          ${item.rekomendasi_operasional}
        </td>
      </tr>
    `;
  }).join('');

  container.innerHTML = rows;
  const scrollWrap = document.getElementById('container-early-warning');
  if (scrollWrap) scrollWrap.scrollTop = 0;
}

function renderEarlyWarningSection(ewCalendar) {
  const countAllEl = document.getElementById('count-status-all');
  const countNormalEl = document.getElementById('count-status-normal');
  const countWaspadaEl = document.getElementById('count-status-waspada');
  const countSiagaEl = document.getElementById('count-status-siaga');

  if (!ewCalendar) return;
  ewCalendarCache = ewCalendar;

  let normalCount = 0;
  let waspadaCount = 0;
  let siagaCount = 0;

  ewCalendar.forEach((item) => {
    const cat = getEarlyWarningCategory(item);
    if (cat === 'NORMAL') normalCount++;
    else if (cat === 'WASPADA') waspadaCount++;
    else if (cat === 'SIAGA') siagaCount++;
  });

  if (countAllEl) countAllEl.innerText = `${ewCalendar.length}`;
  if (countNormalEl) countNormalEl.innerText = `${normalCount}`;
  if (countWaspadaEl) countWaspadaEl.innerText = `${waspadaCount}`;
  if (countSiagaEl) countSiagaEl.innerText = `${siagaCount}`;

  bindEarlyWarningFilters();
  updateEarlyWarningFilterStyles();
  renderEarlyWarningRows();
}

/**
 * 4. Render Titik Kritis: 4 Gerbang Tol Jakarta & 3 Lintas ASDP
 * (Dengan Kebijakan Operasional Kontekstual & Realistis)
 */
function renderCriticalInfrastructureSection(tolList, asdpList) {
  const tolContainer = document.getElementById('executive-tol-cards');
  const asdpContainer = document.getElementById('executive-asdp-cards');

  // A. Gerbang Tol Jakarta (Trans Jawa, Bandung, Merak, Puncak)
  if (tolContainer && tolList) {
    const gates = {};
    tolList.forEach(item => {
      const name = item.gerbang_tol;
      if (!gates[name]) {
        gates[name] = { name: name, keluar: 0, keluar_25: 0, masuk: 0, masuk_25: 0 };
      }
      if (item.arah.toLowerCase().includes('keluar')) {
        gates[name].keluar = item.proyeksi_2026;
        gates[name].keluar_25 = item.realisasi_2025;
      } else {
        gates[name].masuk = item.proyeksi_2026;
        gates[name].masuk_25 = item.realisasi_2025;
      }
    });

    tolContainer.innerHTML = Object.values(gates).map(g => {
      const totalVol = g.keluar + g.masuk;
      const total25 = g.keluar_25 + g.masuk_25;
      const gateGrowth = total25 > 0 ? ((totalVol - total25) / total25 * 100) : 16.0;
      return `
        <div class="p-4 bg-white dark:bg-slate-900 rounded-xl border border-gov-border dark:border-slate-800 shadow-xs hover:border-gov-azure/50 transition-all flex flex-col justify-between">
          <div class="mb-3">
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <span class="text-[10px] font-bold text-gov-azure dark:text-sky-400 uppercase tracking-wider">Proyeksi Barrier Tol</span>
              <span class="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 leading-none">
                Proyeksi ${formatPercent(gateGrowth)}
              </span>
            </div>
            <h4 class="text-xs font-bold text-gov-text dark:text-slate-100 leading-snug min-h-[32px] flex items-center">${g.name}</h4>
          </div>

          <div class="space-y-2 mb-3">
            <div class="p-2 bg-slate-50 rounded-lg flex items-center justify-between text-xs">
              <span class="text-slate-600 flex items-center gap-1.5">
                <i data-lucide="arrow-up-right" class="w-3.5 h-3.5 text-rose-500"></i>
                Proyeksi Keluar (Mudik)
              </span>
              <span class="font-bold text-gov-text num-tabular">${formatNumber(g.keluar)}</span>
            </div>
            <div class="p-2 bg-slate-50 rounded-lg flex items-center justify-between text-xs">
              <span class="text-slate-600 flex items-center gap-1.5">
                <i data-lucide="arrow-down-left" class="w-3.5 h-3.5 text-emerald-600"></i>
                Proyeksi Masuk (Balik)
              </span>
              <span class="font-bold text-gov-text num-tabular">${formatNumber(g.masuk)}</span>
            </div>
          </div>

          <div class="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-gov-muted">
            <span>Total Proyeksi:</span>
            <span class="font-extrabold text-gov-navy num-tabular">${formatNumber(totalVol)} kend</span>
          </div>
        </div>
      `;
    }).join('');
  }

  // B. Lintasan ASDP Penyeberangan (Kebijakan Kontekstual Sesuai SOP Wilayah)
  if (asdpContainer && asdpList) {
    asdpContainer.innerHTML = asdpList.map(a => {
      let policyText = a.kebijakan_operasional;

      // Kontekstualisasi kebijakan operasional spesifik per lintasan
      if (a.lintas.includes('Merak') || a.lintas.includes('Sunda')) {
        policyText = 'Sistem Delaying & Buffer Zone Rest Area KM 43 & 68 Tol Tangerang-Merak, Pengalihan Truk Logistik ke Pelabuhan Ciwandan.';
      } else if (a.lintas.includes('Ketapang') || a.lintas.includes('Bali')) {
        policyText = 'Buffer Zone Terminal Sritanjung Banyuwangi & Pengalihan Angkutan Logistik Berat ke Pelabuhan Jangkar Situbondo.';
      } else if (a.lintas.includes('Ciwandan') || a.lintas.includes('BBJ')) {
        policyText = 'Pelabuhan Penyangga Khusus Truk Logistik Sumbu 3+ (Golongan VII-IX) dan Roda 2 Jalur Banten-Lampung.';
      }

      return `
        <div class="p-4 bg-white rounded-xl border border-gov-border shadow-xs hover:border-gov-azure/50 transition-all flex flex-col justify-between">
          <div>
            <div class="flex items-start justify-between gap-2 mb-2">
              <h4 class="text-xs font-bold text-gov-navy leading-snug">${a.lintas}</h4>
              <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-50 dark:bg-teal-900/30 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 shrink-0">
                Proyeksi ASDP
              </span>
            </div>
            <div class="text-xl font-extrabold text-gov-text num-tabular mb-3">
              ${formatNumber(a.proyeksi_total_2026)}
              <span class="text-xs font-normal text-gov-muted">kendaraan (Total Proyeksi)</span>
            </div>

            <!-- Rincian Moda Kendaraan -->
            <div class="grid grid-cols-3 gap-1.5 mb-3 text-center">
              <div class="p-2 bg-slate-50 rounded-lg">
                <span class="text-[10px] text-slate-500 block">Proyeksi R2</span>
                <span class="text-xs font-bold text-slate-800 num-tabular">${formatNumber(a.proyeksi_motor_r2)}</span>
              </div>
              <div class="p-2 bg-slate-50 rounded-lg">
                <span class="text-[10px] text-slate-500 block">Proyeksi R4</span>
                <span class="text-xs font-bold text-slate-800 num-tabular">${formatNumber(a.proyeksi_mobil_r4)}</span>
              </div>
              <div class="p-2 bg-slate-50 rounded-lg">
                <span class="text-[10px] text-slate-500 block">Proyeksi Truk 3+</span>
                <span class="text-xs font-bold text-slate-800 num-tabular">${formatNumber(a.proyeksi_truk_sumbu3)}</span>
              </div>
            </div>
          </div>

          <div class="p-2.5 bg-blue-50/70 border border-blue-100 rounded-lg text-[11px] text-blue-900 leading-snug">
            <span class="font-bold block mb-0.5">SOP & Kebijakan Operasional:</span>
            ${policyText}
          </div>
        </div>
      `;
    }).join('');
  }
}



/**
 * 5. Sinkronisasi Tinggi Tabel Kalender agar Sejajar Presisi dengan Baris TOTAL KESELURUHAN
 */
function syncCalendarTableHeight() {
  const tableContainer = document.getElementById('container-early-warning');
  const tableModa = document.getElementById('table-moda-share');
  if (!tableContainer || !tableModa) return;

  // Di layar mobile/tablet (< 1024px), jangan force sync
  if (window.innerWidth < 1024) {
    tableContainer.style.height = '480px';
    tableContainer.style.maxHeight = '480px';
    return;
  }

  // Cari baris terakhir di tabel pangsa moda (TOTAL KESELURUHAN)
  const totalRow = tableModa.querySelector('tr:last-child');
  if (!totalRow) return;

  const totalRect = totalRow.getBoundingClientRect();
  const containerRect = tableContainer.getBoundingClientRect();

  // Hitung target height: dari bagian atas container kalender sampai garis bawah baris TOTAL KESELURUHAN
  const targetHeight = Math.round(totalRect.bottom - containerRect.top);

  // Jika target height valid (antara 280px s/d 800px)
  if (targetHeight >= 280 && targetHeight <= 800) {
    tableContainer.style.height = targetHeight + 'px';
    tableContainer.style.maxHeight = targetHeight + 'px';
  }
}

// Pasang event listener resize agar selalu presisi di berbagai ukuran layar / zoom
window.addEventListener('resize', () => {
  syncCalendarTableHeight();
});

// ResizeObserver untuk mendeteksi perubahan ukuran kartu kiri atau font loading
if (typeof ResizeObserver !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => {
    const leftCard = document.querySelector('.lg\\:col-span-5');
    if (leftCard) {
      new ResizeObserver(() => {
        syncCalendarTableHeight();
      }).observe(leftCard);
    }
  });
}
