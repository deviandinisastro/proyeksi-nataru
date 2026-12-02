/**
 * ==============================================================================
 * MAP_GIS.JS: MODUL 4 - PETA SPASIAL DISTRIBUSI SIMPUL MULTIMODA (LEAFLET GIS)
 * Pusat Data dan Informasi (Pusdatin) - Kementerian Perhubungan RI
 * Nataru 2026/2027
 * ==============================================================================
 * Standar Kartografi & Statistik Kemenhub:
 * 1. Ukuran titik simpul dibuat SAMA RATA (Uniform Radius: 4.2px) untuk seluruh 1.212
 *    simpul multimoda terverifikasi agar tidak tumpang tindih.
 * 2. Perbedaan intensitas volume mobilitas diwakili oleh LAPISAN HEATMAP KEPADATAN
 *    dan KETERANGAN PETA SPASIAL di pojok kiri bawah peta (default terlipat rapi).
 * ==============================================================================
 */

let mapInstance = null;
let markerLayerGroup = null;
let heatmapLayerGroup = null;
let baseTileLayerGroup = null;
let activeBasemapType = null;
let currentMapModa = 'ALL';
let showHeatmap = true;
let showMarkers = true;
let mapInitialized = false;
let markersMap = {};
let pinnedMarker = null;
let currentSpatialNodes = [];
let spatialSearchQuery = '';

const BASEMAP_CONFIGS = {
  osm: {
    name: 'OpenStreetMap (Standar Detail)',
    layers: [
      {
        url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
        opts: {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a> contributors &bull; Pusdatin Kemenhub',
          maxZoom: 19
        }
      }
    ]
  },
  satellite: {
    name: 'Citra Satelit (Esri World Imagery)',
    layers: [
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        opts: {
          attribution: '&copy; <a href="https://www.esri.com" target="_blank">Esri</a>, Earthstar Geographics &bull; Pusdatin Kemenhub',
          maxZoom: 18
        }
      },
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        opts: {
          attribution: '',
          maxZoom: 18
        }
      }
    ]
  },
  dark: {
    name: 'Mode Gelap (Esri Dark Canvas)',
    layers: [
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        opts: {
          attribution: '&copy; <a href="https://www.esri.com" target="_blank">Esri</a> &bull; Pusdatin Kemenhub',
          maxZoom: 16
        }
      },
      {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        opts: {
          attribution: '',
          maxZoom: 16
        }
      }
    ]
  }
};

let currentBasemapType = (localStorage.getItem('dss_map_basemap') in BASEMAP_CONFIGS)
  ? localStorage.getItem('dss_map_basemap')
  : 'osm';

const UNIFORM_RADIUS = 4.2; // Ukuran titik sama rata sesuai arahan statistisi rapat
const INDONESIA_BOUNDS = [[-10.8, 95.0], [5.8, 141.0]]; // Batas koordinat seluruh kepulauan Indonesia

const SIMPUL_NAMES = {
  'Angkutan Udara': 'Bandara',
  'Kereta Api': 'Stasiun KA',
  'Angkutan Laut': 'Pelabuhan Laut',
  'Angkutan Jalan': 'Terminal Bus',
  'Angkutan SDP': 'Pelabuhan Penyeberangan'
};

function getNodeSimpulLabel(node) {
  return SIMPUL_NAMES[node.moda] || node.moda_label || node.moda;
}

const MAP_MODA_COLORS = {
  'Angkutan Udara': '#1A56A8',
  'Kereta Api': '#388AEB',
  'Angkutan SDP': '#52B2CF',
  'Angkutan Jalan': '#5EBA9F',
  'Angkutan Laut': '#6D94BF'
};

function getMapNodeColor(node) {
  return MAP_MODA_COLORS[node.moda] || node.color || '#003882';
}

const MAP_MODA_CONFIG = [
  { key: 'ALL', label: 'Semua Simpul (1.212)', moda_name: 'Multimoda', unit_name: 'Nasional', color: '#003882', makro_total: 18462913 },
  { key: 'Angkutan Udara', label: '✈️ Bandara (257)', moda_name: 'Bandara', unit_name: 'Bandara', color: '#1A56A8', makro_total: 4880174 },
  { key: 'Kereta Api', label: '🚆 Stasiun KA (197)', moda_name: 'Stasiun KA', unit_name: 'Stasiun KA', color: '#388AEB', makro_total: 4062995 },
  { key: 'Angkutan Laut', label: '🚢 Pelabuhan Laut (267)', moda_name: 'Pelabuhan Laut', unit_name: 'Pelabuhan Laut', color: '#6D94BF', makro_total: 2268857 },
  { key: 'Angkutan Jalan', label: '🚌 Terminal Bus (215)', moda_name: 'Terminal Bus', unit_name: 'Terminal Bus', color: '#5EBA9F', makro_total: 3434854 },
  { key: 'Angkutan SDP', label: '⛴️ Pelabuhan Penyeberangan (276)', moda_name: 'Pelabuhan Penyeberangan', unit_name: 'Pelabuhan Penyeberangan', color: '#52B2CF', makro_total: 3816033 }
];

function renderMapModule() {
  const nodes = window.DSS_STATE.spatialNodes;
  if (!nodes || nodes.length === 0) return;

  if (!mapInitialized) {
    initLeafletMap();
    setupMapControls();
    mapInitialized = true;
  } else {
    updateBasemap();
  }

  setTimeout(() => {
    if (mapInstance) {
      mapInstance.invalidateSize();
      fitIndonesiaMap();
    }
  }, 150);

  refreshMapLayers();
}

/**
 * Menyesuaikan zoom & batas peta agar seluruh pulau Indonesia (Sabang s/d Merauke) terlihat proporsional
 */
function fitIndonesiaMap() {
  if (!mapInstance) return;
  mapInstance.fitBounds(INDONESIA_BOUNDS, {
    padding: [15, 15],
    animate: true
  });
}

/**
 * Inisialisasi Peta Leaflet dengan Basemap OpenStreetMap
 */
function initLeafletMap() {
  const mapContainer = document.getElementById('gis-map-canvas');
  if (!mapContainer || mapInstance) return;

  mapInstance = L.map('gis-map-canvas', {
    center: [-2.2, 118.0],
    zoom: 4.8,
    minZoom: 4,
    maxZoom: 18,
    zoomControl: false
  });

  // Zoom Control di Kanan Atas
  L.control.zoom({ position: 'topright' }).addTo(mapInstance);

  // Layer Group Urutan: Heatmap (bawah) -> Simpul Markers (atas)
  heatmapLayerGroup = L.layerGroup().addTo(mapInstance);
  markerLayerGroup = L.layerGroup().addTo(mapInstance);

  // Pasang Keterangan Peta di Pojok Kiri Bawah (Default Tertutup Rapi)
  setupMapLegend();

  // Pasang Basemap Resmi (Default OpenStreetMap Standar Detail)
  applyBasemap(currentBasemapType, true);

  // Reset status pin saat popup tertutup (lewat tombol close 'x' atau klik area peta kosong)
  mapInstance.on('popupclose', function(e) {
    if (pinnedMarker && (!e.popup || e.popup === pinnedMarker.getPopup())) {
      pinnedMarker = null;
    }
  });

  // Saat area peta kosong diklik, lepaskan status pin
  mapInstance.on('click', function() {
    pinnedMarker = null;
  });
}

/**
 * Terapkan Basemap Pilihan (Default: OpenStreetMap Standar Detail)
 * Memastikan peta di Mode Gelap tetap memiliki detail jalan, kota, rel KA, dan topografi selengkap Mode Terang.
 */
function applyBasemap(type, force = false) {
  if (!mapInstance) return;
  const targetType = BASEMAP_CONFIGS[type] ? type : 'osm';

  if (!force && activeBasemapType === targetType && baseTileLayerGroup) {
    return; // Sudah aktif, tidak perlu re-render tiles agar tidak flickering
  }

  if (baseTileLayerGroup) {
    mapInstance.removeLayer(baseTileLayerGroup);
    baseTileLayerGroup = null;
  }

  const cfg = BASEMAP_CONFIGS[targetType];
  baseTileLayerGroup = L.layerGroup();
  cfg.layers.forEach(l => {
    L.tileLayer(l.url, l.opts).addTo(baseTileLayerGroup);
  });
  baseTileLayerGroup.addTo(mapInstance);
  activeBasemapType = targetType;

  // Sinkronisasi elemen select jika ada di UI
  const basemapSelect = document.getElementById('gis-basemap-select');
  if (basemapSelect && basemapSelect.value !== targetType) {
    basemapSelect.value = targetType;
  }
}

/**
 * Memperbarui Basemap Sesuai Preferensi Pengguna (Default: OpenStreetMap Standar Detail)
 */
function updateBasemap() {
  if (!mapInstance) return;
  applyBasemap(currentBasemapType);
}

/**
 * Setup Kotak Keterangan Peta di Pojok Kiri Bawah (Membebaskan Area Papua & Indonesia Timur)
 * Default: TERTUTUP RAPI (Collapsed) agar Tidak Menutupi Pulau/Simpul Manapun
 */
function setupMapLegend() {
  const legend = L.control({ position: 'bottomleft' });

  legend.onAdd = function() {
    const div = L.DomUtil.create('div', 'leaflet-bar border-0 shadow-none bg-transparent');
    div.innerHTML = `
      <div class="p-2.5 rounded-xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 text-[11px] shadow-lg max-w-[245px] font-sans">
        <!-- Header Baris Atas dengan Tombol Buka / Ciutkan (Default Tertutup Rapi) -->
        <div id="legend-header-toggle" class="flex items-center justify-between gap-2 cursor-pointer select-none" title="Klik untuk Buka / Ciutkan Keterangan Peta">
          <div class="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 text-xs">
            <span class="text-gov-azure font-extrabold">🗺️</span>
            <span>Keterangan Peta Spasial</span>
          </div>
          <span id="legend-toggle-icon" class="text-[10px] text-slate-500 dark:text-slate-400 font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">▼</span>
        </div>

        <!-- Isi Konten Legenda yang Secara Default Diciutkan (Hidden) agar Peta Bebas Hambatan -->
        <div id="legend-body" class="space-y-2.5 pt-2 hidden">
          <!-- Bagian 1: Intensitas Kepadatan Arus (Heatmap) -->
          <div>
            <div class="font-bold text-slate-800 dark:text-slate-100 flex items-center justify-between mb-1">
              <span class="flex items-center gap-1.5">
                <span class="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-sky-400 via-amber-400 to-rose-500"></span>
                <span>Intensitas Kepadatan Arus:</span>
              </span>
              <span class="text-[9px] font-semibold text-gov-navy dark:text-sky-300 px-1.5 py-0.2 bg-blue-50 dark:bg-blue-950/40 rounded">Posko Nataru</span>
            </div>
            <div class="h-2 rounded-full bg-gradient-to-r from-sky-400 via-emerald-400 via-amber-400 to-rose-600 mb-1"></div>
            <div class="flex justify-between text-[9px] text-slate-500 dark:text-slate-400 font-semibold">
              <span>Rendah</span>
              <span>Sedang</span>
              <span>Padat</span>
              <span>Puncak Beban</span>
            </div>
            <div class="text-[8.5px] text-slate-400 dark:text-slate-500 italic mt-0.5 leading-tight">
              *Normalisasi Kernel Density thd. Soetta (Simpul Terpadat)
            </div>
          </div>

          <!-- Bagian 2: Titik Simpul per Moda (Ukuran Seragam) -->
          <div class="border-t border-slate-100 dark:border-slate-800 pt-2 space-y-1">
            <div class="font-bold text-slate-800 dark:text-slate-100 text-[10px] uppercase tracking-wider mb-1 flex items-center justify-between">
              <span>Simpul Terpetakan (Ukuran Seragam)</span>
              <span class="text-[9px] text-slate-400 font-normal">1.212 Titik</span>
            </div>
            <div class="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] text-slate-700 dark:text-slate-300">
              <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-[#1A56A8] shrink-0 border border-white"></span> Bandara (257)</span>
              <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-[#388AEB] shrink-0 border border-white"></span> Stasiun KA (197)</span>
              <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-[#6D94BF] shrink-0 border border-white"></span> Pelabuhan Laut (267)</span>
              <span class="flex items-center gap-1.5"><span class="w-2 h-2 rounded-full bg-[#5EBA9F] shrink-0 border border-white"></span> Terminal Bus (215)</span>
              <span class="flex items-center gap-1.5 col-span-2"><span class="w-2 h-2 rounded-full bg-[#52B2CF] shrink-0 border border-white"></span> Pelabuhan Penyeberangan (276)</span>
            </div>
          </div>
        </div>
      </div>
    `;

    // Mencegah interaksi peta saat mengklik keterangan
    L.DomEvent.disableClickPropagation(div);
    L.DomEvent.disableScrollPropagation(div);

    // Event listener ciutkan / buka (default: collapsed)
    const toggleBtn = div.querySelector('#legend-header-toggle');
    const legendBody = div.querySelector('#legend-body');
    const toggleIcon = div.querySelector('#legend-toggle-icon');

    if (toggleBtn && legendBody && toggleIcon) {
      let isCollapsed = true; // Default tertutup rapi
      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        isCollapsed = !isCollapsed;
        if (isCollapsed) {
          legendBody.classList.add('hidden');
          toggleIcon.textContent = '▼';
          toggleBtn.classList.remove('border-b', 'pb-2');
        } else {
          legendBody.classList.remove('hidden');
          toggleIcon.textContent = '▲';
          toggleBtn.classList.add('border-b', 'pb-2');
        }
      });
    }

    return div;
  };

  legend.addTo(mapInstance);
}

/**
 * Setup Tombol Filter Moda, Toggle Heatmap, dan Reset Peta
 */
function setupMapControls() {
  const filterContainer = document.getElementById('gis-moda-pills');
  const btnResetMap = document.getElementById('btn-reset-map');
  const btnToggleHeatmap = document.getElementById('btn-toggle-heatmap');

  if (filterContainer) {
    filterContainer.innerHTML = MAP_MODA_CONFIG.map(m => `
      <button 
        data-map-moda="${m.key}"
        class="map-pill px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1.5 ${
          m.key === currentMapModa 
            ? 'bg-gov-navy text-white border-gov-navy shadow-xs font-bold' 
            : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-gov-border dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/60'
        }"
      >
        <span>${m.label}</span>
      </button>
    `).join('');

    filterContainer.querySelectorAll('.map-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-map-moda');
        if (target) {
          currentMapModa = target;
          filterContainer.querySelectorAll('.map-pill').forEach(b => {
            if (b.getAttribute('data-map-moda') === target) {
              b.className = 'map-pill px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 bg-gov-navy text-white border-gov-navy shadow-xs';
            } else {
              b.className = 'map-pill px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1.5 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-gov-border dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/60';
            }
          });
          refreshMapLayers();
        }
      });
    });
  }

  // Pemilih Gaya / Tipe Peta Dasar (Basemap)
  const basemapSelect = document.getElementById('gis-basemap-select');
  if (basemapSelect) {
    basemapSelect.value = currentBasemapType;
    basemapSelect.addEventListener('change', (e) => {
      currentBasemapType = e.target.value;
      localStorage.setItem('dss_map_basemap', currentBasemapType);
      applyBasemap(currentBasemapType, true);
    });
  }

  // Toggle Heatmap Layer
  if (btnToggleHeatmap) {
    btnToggleHeatmap.onclick = () => {
      showHeatmap = !showHeatmap;
      updateToggleBtnState(btnToggleHeatmap, showHeatmap, 'Heatmap Kepadatan');
      refreshMapLayers();
    };
  }

  // Reset Peta ke Seluruh Indonesia dengan Batas Wilayah Lengkap
  if (btnResetMap) {
    btnResetMap.addEventListener('click', (e) => {
      e.preventDefault();
      fitIndonesiaMap();
    });
  }

  const searchInput = document.getElementById('gis-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      spatialSearchQuery = e.target.value;
      renderSpatialTable(currentSpatialNodes);
    });
  }

  // Render ulang ikon Lucide jika diperlukan
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
}

function updateToggleBtnState(btn, isActive, label) {
  if (isActive) {
    btn.className = 'px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 bg-gov-navy text-white border-gov-navy shadow-xs hover:bg-gov-navy/90';
  } else {
    btn.className = 'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1.5 bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-gov-border dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/60 opacity-60';
  }
}

/**
 * Refresh Seluruh Layer Peta (Heatmap, Markers Sama Rata)
 */
function refreshMapLayers() {
  if (!mapInstance || !window.DSS_STATE.spatialNodes) return;

  const allNodes = window.DSS_STATE.spatialNodes;
  const filteredNodes = currentMapModa === 'ALL'
    ? [...allNodes]
    : allNodes.filter(n => n.moda === currentMapModa);

  // Pastikan simpul diurutkan berdasarkan proyeksi volume 2026 tertinggi
  filteredNodes.sort((a, b) => (b.proyeksi_2026 || 0) - (a.proyeksi_2026 || 0));

  // Tetapkan Peringkat Dinamis Sesuai Filter Aktif yang Dipilih User
  const currentModaCfg = MAP_MODA_CONFIG.find(m => m.key === currentMapModa) || MAP_MODA_CONFIG[0];
  const isAll = currentMapModa === 'ALL';
  const unitLabel = isAll ? 'Nasional' : (currentModaCfg.unit_name || currentModaCfg.moda_name);

  filteredNodes.forEach((node, idx) => {
    node.dynamic_rank = idx + 1;
    node.dynamic_unit = unitLabel;
    node.dynamic_total = filteredNodes.length;
  });

  // 1. Info Teks di Atas Peta & Ringkasan KPI Spasial (Terpisah, Rapi, Proporsional & Presisi)
  const countEl = document.getElementById('gis-nodes-count');
  const volEl = document.getElementById('gis-nodes-volume');
  const officialProj = currentModaCfg.makro_total || 18462913;
  const modaLabel = isAll ? 'Total Proyeksi Nasional' : `Proyeksi ${currentModaCfg.unit_name || currentModaCfg.moda_name}`;

  if (countEl) {
    if (isAll) {
      countEl.innerText = `${filteredNodes.length} Simpul Multimoda Terpetakan`;
    } else {
      countEl.innerText = `${filteredNodes.length} ${currentModaCfg.unit_name || currentModaCfg.moda_name} Terpetakan`;
    }
  }

  // Update 3 Kartu Ringkasan Proyeksi Spasial (Terpisah dari Header Peta agar Tidak Kehimpit)
  const summaryTitleEl = document.getElementById('gis-summary-moda-title');
  const summaryVolEl = document.getElementById('gis-summary-total-vol');
  const summaryNodeCountEl = document.getElementById('gis-summary-node-count');
  const summaryNodeSubEl = document.getElementById('gis-summary-node-sub');
  const summaryTopNodeEl = document.getElementById('gis-summary-top-node');
  const summaryTopVolEl = document.getElementById('gis-summary-top-vol');

  if (summaryTitleEl) summaryTitleEl.innerText = modaLabel;
  if (summaryVolEl) summaryVolEl.innerText = formatNumber(officialProj);

  if (summaryNodeCountEl) {
    summaryNodeCountEl.innerText = isAll ? `${filteredNodes.length} Simpul Multimoda` : `${filteredNodes.length} ${currentModaCfg.unit_name || currentModaCfg.moda_name}`;
  }
  if (summaryNodeSubEl) {
    summaryNodeSubEl.innerText = isAll ? 'Tersebar di 38 Provinsi Nusantara' : 'Titik Pantau Terverifikasi Pusdatin';
  }

  // Simpul Terpadat #1 sesuai filter moda (Gunakan properti .nama & .moda_label resmi)
  const topNode = filteredNodes[0] || null;
  if (topNode) {
    const nodeName = topNode.nama || topNode.nama_simpul || 'Simpul Pantauan';
    const fullName = topNode.moda_label ? `${topNode.moda_label} ${nodeName}` : nodeName;
    const shareOfModa = ((topNode.proyeksi_2026 / officialProj) * 100).toFixed(2).replace('.', ',');
    if (summaryTopVolEl) {
      summaryTopVolEl.innerText = `${formatNumber(topNode.proyeksi_2026)} Orang`;
    }
    if (summaryTopNodeEl) {
      summaryTopNodeEl.innerText = `${fullName} \u2022 ${shareOfModa}% Beban`;
      summaryTopNodeEl.title = `${fullName} (${shareOfModa}% Beban)`;
    }
  }

  if (volEl) {
    volEl.innerHTML = `
      <span class="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
        <i data-lucide="trending-up" class="w-3.5 h-3.5 text-gov-navy dark:text-sky-400 shrink-0"></i>
        <span class="font-semibold">${modaLabel}:</span>
      </span>
      <span class="text-gov-navy dark:text-sky-400 font-extrabold text-xs sm:text-sm num-tabular ml-0.5 sm:ml-1">${formatNumber(officialProj)} Orang</span>
    `;
  }

  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // 2. Render Lapisan Heatmap (Kepadatan Spasial Halus)
  renderHeatmapLayer(filteredNodes);

  // 3. Render Titik Simpul Marker (SAMA RATA / UNIFORM RADIUS)
  renderEqualMarkers(filteredNodes);

  // 4. Render Tabel Direktori Geospasial Simpul Terpetakan
  renderSpatialTable(filteredNodes);
}

/**
 * Render Lapisan Heatmap Kepadatan (Menjawab: "Yang membedakan volumenya itu dari heatmap")
 */
function renderHeatmapLayer(nodes) {
  if (!heatmapLayerGroup) return;
  heatmapLayerGroup.clearLayers();

  if (!showHeatmap || typeof L.heatLayer !== 'function') return;

  const maxVol = Math.max(...nodes.map(n => n.proyeksi_2026 || 0), 100000);

  const heatPoints = nodes.map(n => {
    const vol = n.proyeksi_2026 || 0;
    // Skala intensitas normalisasi logaritmik agar wilayah luar Jawa tetap memancarkan panas secara seimbang
    const intensity = Math.min(1.0, Math.max(0.18, Math.pow(vol / maxVol, 0.4)));
    return [n.lat, n.lon, intensity];
  });

  const heatLayer = L.heatLayer(heatPoints, {
    radius: 30,
    blur: 20,
    maxZoom: 11,
    minOpacity: 0.38,
    gradient: {
      0.15: '#38BDF8', // Cyan Lembut
      0.35: '#10B981', // Hijau Normal
      0.60: '#FBBF24', // Amber Padat
      0.82: '#F97316', // Oranye Tinggi
      1.00: '#EF4444'  // Merah Puncak
    }
  });

  heatmapLayerGroup.addLayer(heatLayer);
}

/**
 * Render Titik Simpul Lingkaran (SAMA RATA / UNIFORM RADIUS: 4.2px)
 */
function renderEqualMarkers(nodes) {
  if (!markerLayerGroup) return;
  markerLayerGroup.clearLayers();
  markersMap = {};
  pinnedMarker = null;

  if (!showMarkers) return;

  const currentModaCfg = MAP_MODA_CONFIG.find(m => m.key === currentMapModa) || MAP_MODA_CONFIG[0];
  const isAll = currentMapModa === 'ALL';
  const unitLabel = isAll ? 'Nasional' : (currentModaCfg.unit_name || currentModaCfg.moda_name);

  nodes.forEach(node => {
    const rank = node.dynamic_rank || 1;
    const isTop10 = rank <= 10;
    const vol = node.proyeksi_2026 || 0;

    // Titik lingkaran dengan UKURAN SAMA RATA (UNIFORM RADIUS: 4.2px)
    const marker = L.circleMarker([node.lat, node.lon], {
      radius: UNIFORM_RADIUS,
      fillColor: getMapNodeColor(node),
      color: isTop10 ? '#F59E0B' : '#FFFFFF',
      weight: isTop10 ? 1.8 : 1.1,
      opacity: 1.0,
      fillOpacity: 0.95
    });

    // Efek Hover Preview Sementara & Pinning Permanen Saat Titik Diklik
    marker.on('mouseover', function() {
      this.setStyle({ radius: 6.5, weight: 2.2, fillOpacity: 1.0 });
      // Tampilkan popup tooltip sementara jika belum ada titik yang dikunci (pinned) dengan klik
      if (!pinnedMarker) {
        this.openPopup();
      }
    });

    marker.on('mouseout', function() {
      this.setStyle({ radius: UNIFORM_RADIUS, weight: isTop10 ? 1.8 : 1.1, fillOpacity: 0.95 });
      // Langsung tutup popup jika titik ini belum diklik (hanya sementara saat kursor melintas)
      if (!pinnedMarker) {
        this.closePopup();
      }
    });

    marker.on('click', function(e) {
      // Saat titik diklik, kunci (pin) agar popup tetap muncul permanen
      pinnedMarker = this;
      this.openPopup();
      if (e && e.originalEvent) {
        L.DomEvent.stopPropagation(e);
      }
    });

    // Badge Peringkat Dinamis Sesuai Filter Moda yang Sedang Dipilih
    let rankBadge = '';
    if (rank === 1) {
      rankBadge = `<span class="px-2 py-0.5 rounded text-[10px] font-extrabold bg-amber-500 text-white shadow-xs">#1 ${unitLabel}</span>`;
    } else if (rank === 2) {
      rankBadge = `<span class="px-2 py-0.5 rounded text-[10px] font-extrabold bg-slate-400 text-white shadow-xs">#2 ${unitLabel}</span>`;
    } else if (rank === 3) {
      rankBadge = `<span class="px-2 py-0.5 rounded text-[10px] font-extrabold bg-amber-700 text-white shadow-xs">#3 ${unitLabel}</span>`;
    } else if (rank <= 10) {
      rankBadge = `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">Top 10 ${unitLabel} (#${rank})</span>`;
    } else {
      rankBadge = `<span class="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">Peringkat #${rank} ${unitLabel}</span>`;
    }

    const yoy = node.pertumbuhan_pct != null ? node.pertumbuhan_pct : 0;
    let yoyBadge = '';
    if (node.realisasi_2025 === 0) {
      yoyBadge = '<span class="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-400">N/A</span>';
    } else if (yoy > 0) {
      yoyBadge = `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">+${yoy.toFixed(2)}%</span>`;
    } else if (yoy < 0) {
      yoyBadge = `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">${yoy.toFixed(2)}%</span>`;
    } else {
      yoyBadge = '<span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">0.0%</span>';
    }

    // Popup Detail Lengkap (Nama Simpul Ditampilkan Penuh Tanpa Truncate)
    const popupHtml = `
      <div class="p-2.5 space-y-2 min-w-[260px] max-w-[320px] text-xs font-sans">
        <div class="flex items-start justify-between gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
          <div class="font-extrabold text-slate-900 dark:text-slate-100 text-xs leading-snug break-words pr-1.5">
            ${node.nama}
          </div>
          <span class="px-2 py-0.5 rounded text-[10px] font-bold text-white shrink-0 shadow-2xs" style="background-color: ${getMapNodeColor(node)}">
            ${getNodeSimpulLabel(node)}
          </span>
        </div>
        <div class="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>Provinsi: <strong class="text-slate-700 dark:text-slate-300">${node.provinsi || '-'}</strong></span>
          ${rankBadge}
        </div>
        <div class="p-2 bg-slate-50 dark:bg-slate-800/70 rounded-lg border border-slate-100 dark:border-slate-700/60 space-y-1 text-[11px]">
          <div class="flex items-center justify-between font-extrabold text-gov-navy dark:text-sky-400">
            <span>Proyeksi Nataru 2026:</span>
            <span class="num-tabular font-bold">${formatNumber(vol)} org</span>
          </div>
          <div class="flex items-center justify-between text-slate-600 dark:text-slate-300">
            <span>Realisasi Baseline 2025:</span>
            <span class="num-tabular font-semibold text-slate-800 dark:text-slate-200">${formatNumber(node.realisasi_2025)} org</span>
          </div>
          <div class="flex items-center justify-between pt-1 border-t border-slate-200/80 dark:border-slate-700/80">
            <span class="text-slate-600 dark:text-slate-400">Pertumbuhan (YoY):</span>
            ${yoyBadge}
          </div>
          <div class="flex items-center justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
            <span>Pangsa terhadap Moda:</span>
            <span class="num-tabular">${(node.porsi_share_pct || 0).toLocaleString('id-ID')}%</span>
          </div>
        </div>
      </div>
    `;

    marker.bindPopup(popupHtml, { 
      maxWidth: 340, 
      minWidth: 260, 
      autoPan: false, 
      closeButton: true 
    });
    markerLayerGroup.addLayer(marker);
    if (node.id) {
      markersMap[node.id] = marker;
    }
  });
}


/**
 * ==============================================================================
 * RENDER TABEL DIREKTORI GEOSPASIAL SIMPUL (1.212 SIMPUL TERPETAKAN)
 * ==============================================================================
 */
function renderSpatialTable(nodes) {
  currentSpatialNodes = nodes;
  const tbody = document.getElementById('gis-table-body');
  const counterEl = document.getElementById('gis-table-counter');
  if (!tbody) return;

  const currentModaCfg = MAP_MODA_CONFIG.find(m => m.key === currentMapModa) || MAP_MODA_CONFIG[0];
  const isAll = currentMapModa === 'ALL';
  const unitLabel = isAll ? 'Simpul' : (currentModaCfg.unit_name || 'Simpul');

  const q = spatialSearchQuery.trim().toLowerCase();
  const displayNodes = q
    ? nodes.filter(n => (n.nama || '').toLowerCase().includes(q) || (n.provinsi || '').toLowerCase().includes(q))
    : nodes;

  if (counterEl) {
    counterEl.innerText = `${displayNodes.length} dari ${nodes.length} ${unitLabel}`;
  }

  if (displayNodes.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="10" class="py-8 text-center text-slate-400 dark:text-slate-500 text-xs">
          <i data-lucide="search-x" class="w-6 h-6 mx-auto mb-2 opacity-50"></i>
          Tidak ditemukan simpul yang cocok dengan pencarian "${spatialSearchQuery}".
        </td>
      </tr>
    `;
    if (typeof lucide !== 'undefined') lucide.createIcons();
    return;
  }

  tbody.innerHTML = displayNodes.map(node => {
    const rank = node.dynamic_rank || 1;
    let rankBadge = '';
    if (rank === 1) {
      rankBadge = '<span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500 text-white font-extrabold text-[10px] shadow-xs">1</span>';
    } else if (rank === 2) {
      rankBadge = '<span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-400 text-white font-extrabold text-[10px] shadow-xs">2</span>';
    } else if (rank === 3) {
      rankBadge = '<span class="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-700 text-white font-extrabold text-[10px] shadow-xs">3</span>';
    } else {
      rankBadge = `<span class="text-slate-500 dark:text-slate-400 font-semibold text-[11px]">#${rank}</span>`;
    }

    const yoy = node.pertumbuhan_pct != null ? node.pertumbuhan_pct : 0;
    let yoyBadge = '';
    if (node.realisasi_2025 === 0) {
      yoyBadge = '<span class="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-400">N/A</span>';
    } else if (yoy > 0) {
      yoyBadge = `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">+${yoy.toFixed(2)}%</span>`;
    } else if (yoy < 0) {
      yoyBadge = `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">${yoy.toFixed(2)}%</span>`;
    } else {
      yoyBadge = '<span class="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">0.0%</span>';
    }

    return `
      <tr class="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors border-b border-slate-100 dark:border-slate-800/60">
        <td class="py-2.5 px-3 text-center">${rankBadge}</td>
        <td class="py-2.5 px-3">
          <div class="font-bold text-slate-900 dark:text-slate-100 text-xs">${node.nama}</div>
        </td>
        <td class="py-2.5 px-3 whitespace-nowrap">
          <span class="px-2 py-0.5 rounded text-[10px] font-bold text-white shadow-2xs" style="background-color: ${getMapNodeColor(node)}">
            ${getNodeSimpulLabel(node)}
          </span>
        </td>
        <td class="py-2.5 px-3 whitespace-nowrap text-xs text-slate-600 dark:text-slate-300">
          ${node.provinsi || '-'}
        </td>
        <td class="py-2.5 px-3 text-center whitespace-nowrap num-mono text-[10px] text-slate-400 dark:text-slate-500">
          ${node.lat ? node.lat.toFixed(4) : '-'}, ${node.lon ? node.lon.toFixed(4) : '-'}
        </td>
        <td class="py-2.5 px-3 text-right num-tabular text-slate-600 dark:text-slate-300 text-xs">
          ${formatNumber(node.realisasi_2025)}
        </td>
        <td class="py-2.5 px-3 text-right num-tabular font-extrabold text-gov-navy dark:text-sky-400 text-xs">
          ${formatNumber(node.proyeksi_2026)}
        </td>
        <td class="py-2.5 px-3 text-center whitespace-nowrap">
          ${yoyBadge}
        </td>
        <td class="py-2.5 px-3 text-right num-tabular font-semibold text-slate-700 dark:text-slate-300 text-xs">
          ${(node.porsi_share_pct || 0).toLocaleString('id-ID')}%
        </td>
        <td class="py-2.5 px-3 text-center whitespace-nowrap">
          <button 
            type="button" 
            onclick="window.focusMapNode('${node.id}')"
            class="px-2.5 py-1 rounded-md bg-gov-navy dark:bg-sky-600 text-white hover:bg-gov-navy/90 text-[10px] font-bold inline-flex items-center gap-1 shadow-xs transition-all active:scale-95"
            title="Arahkan dan perbesar peta ke simpul ini"
          >
            <i data-lucide="map-pin" class="w-3 h-3"></i>
            <span>Peta</span>
          </button>
        </td>
      </tr>
    `;
  }).join('');

  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
}

/**
 * Interaksi Zoom & Sorot Langsung ke Titik Simpul di Peta Leaflet
 */
window.focusMapNode = function(id) {
  const node = (window.DSS_STATE.spatialNodes || []).find(n => n.id === id);
  if (!node || !mapInstance) return;

  const canvas = document.getElementById('gis-map-canvas');
  if (canvas) {
    canvas.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  mapInstance.flyTo([node.lat, node.lon], 11, { animate: true, duration: 1.0 });

  setTimeout(() => {
    const marker = markersMap[id];
    if (marker) {
      pinnedMarker = marker; // Kunci (pin) marker agar popup tetap terbuka permanen
      marker.openPopup();
    }
  }, 1100);
};
