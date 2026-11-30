/**
 * Amber Box Tracker — Frontend Application Core
 * Vanilla ES6+, Zero-build-step, Realtime SSE, Virtual Shelf Grid, Web Speech
 */

// ============================================================
// CONFIGURATION & SEED FALLBACK DATA
// ============================================================
const API_BASE = '';

const MOCK_CAMERAS = [
  { id: 'cam-01', name: 'Gate 1 Entrance', kind: 'gate', level: 1, status: 'live', fps: 10.4 },
  { id: 'cam-02', name: 'Hoist Lower Deck', kind: 'hoist', level: 1, status: 'live', fps: 9.8 },
  { id: 'cam-03', name: 'Floor 2 Hoist Landing', kind: 'floor_entrance', level: 2, status: 'live', fps: 11.2 },
  { id: 'cam-04', name: 'Aisle L2-B Storage', kind: 'aisle', level: 2, status: 'live', fps: 8.5 },
  { id: 'cam-05', name: 'Aisle L3-A Storage', kind: 'aisle', level: 3, status: 'live', fps: 9.1 }
];

const MOCK_CARTONS = [
  { id: 'c1', label_code: 'BV2401', item_name: '2in Stainless Ball Valve', po_number: 'PO-9912', dest_level: 2, dest_shelf_code: 'L2-B2', status: 'misplaced', last_seen_at: '2 mins ago', last_seen_level: 3, last_seen_shelf: 'L3-A1', last_seen_camera: 'Aisle L3-A Storage', last_snapshot: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="%231e293b"/><text x="150" y="100" fill="%23f59e0b" font-family="sans-serif" font-size="20" text-anchor="middle">BV2401 · 2in Valve</text></svg>' },
  { id: 'c2', label_code: 'DM0402', item_name: 'Diaphragm Valve 50mm', po_number: 'PO-9912', dest_level: 2, dest_shelf_code: 'L2-B1', status: 'in_transit', last_seen_at: '5 mins ago', last_seen_level: 1, last_seen_shelf: null, last_seen_camera: 'Gate 1 Entrance', last_snapshot: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="%231e293b"/><text x="150" y="100" fill="%233b82f6" font-family="sans-serif" font-size="20" text-anchor="middle">DM0402 · Diaphragm</text></svg>' },
  { id: 'c3', label_code: 'EF1105', item_name: 'Class 150 Blind Flange', po_number: 'PO-9915', dest_level: 2, dest_shelf_code: 'L2-B3', status: 'stored', last_seen_at: '12 mins ago', last_seen_level: 2, last_seen_shelf: 'L2-B3', last_seen_camera: 'Aisle L2-B Storage', last_snapshot: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="%231e293b"/><text x="150" y="100" fill="%2310b981" font-family="sans-serif" font-size="20" text-anchor="middle">EF1105 · Blind Flange</text></svg>' },
  { id: 'c4', label_code: 'FL8802', item_name: 'M16 Galvanised Hex Bolt Pk100', po_number: 'PO-9920', dest_level: 3, dest_shelf_code: 'L3-A1', status: 'stored', last_seen_at: '25 mins ago', last_seen_level: 3, last_seen_shelf: 'L3-A1', last_seen_camera: 'Aisle L3-A Storage', last_snapshot: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="%231e293b"/><text x="150" y="100" fill="%2310b981" font-family="sans-serif" font-size="20" text-anchor="middle">FL8802 · M16 Bolts</text></svg>' },
  { id: 'c5', label_code: 'EL5501', item_name: '25mm Steel Conduit 3m', po_number: 'PO-9925', dest_level: 3, dest_shelf_code: 'L3-A2', status: 'in_transit', last_seen_at: '30 mins ago', last_seen_level: 1, last_seen_shelf: null, last_seen_camera: 'Hoist Lower Deck', last_snapshot: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="%231e293b"/><text x="150" y="100" fill="%233b82f6" font-family="sans-serif" font-size="20" text-anchor="middle">EL5501 · Conduit</text></svg>' }
];

const MOCK_DELIVERIES = [
  {
    id: 'DEL-2211',
    event_name: 'Valves & High Pressure Fittings',
    date: '2026-11-25',
    supplier: 'Apex Flow Control Ltd',
    gate: 'Gate 1 North',
    status: 'pending',
    cartons: ['BV2401', 'DM0402', 'EF1105', 'BV2402', 'DM0403', 'EF1106']
  },
  {
    id: 'DEL-2190',
    event_name: 'Fasteners & Conduit Batch B',
    date: '2026-11-24',
    supplier: 'Metals & Hardware Direct',
    gate: 'Gate 2 Hoist',
    status: 'received',
    cartons: ['FL8802', 'EL5501', 'FL8803']
  }
];

let localAlerts = [
  {
    id: 'ALT-101',
    type: 'wrong_floor',
    status: 'open',
    carton_code: 'BV2401',
    item_name: '2in Stainless Ball Valve',
    message: 'Box BV2401 is on Floor 3 — belongs on Floor 2, shelf L2-B2.',
    snapshot_path: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="%231e293b"/><text x="150" y="100" fill="%23ef4444" font-family="sans-serif" font-size="16" text-anchor="middle">ALERT: BV2401 on Floor 3</text></svg>',
    created_at: '3 minutes ago',
    shelf_light_events: [{ shelf: 'L2-B2', cmd: 'blink', color: 'blue' }, { shelf: 'L3-A1', cmd: 'blink_red', color: 'red' }]
  }
];

// ============================================================
// APP STATE
// ============================================================
const appState = {
  activeTab: 'live',
  cameras: [],
  cartons: [],
  deliveries: [],
  alerts: [],
  selectedDeliveryId: 'DEL-2211',
  speechSynthesisEnabled: true,
  isRecognizing: false
};

// ============================================================
// INITIALIZATION
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  initLiveClock();
  initNavTabs();
  initAmberPanel();
  initCameras();
  initAlerts();
  initCartons();
  initReceive();
  initFindAndGrid();
  initSSEAlerts();
  initGridStatePolling();
});

// Live Clock
function initLiveClock() {
  const clockEl = document.getElementById('liveClock');
  const update = () => {
    const now = new Date();
    clockEl.textContent = now.toTimeString().split(' ')[0] + ' UTC';
  };
  update();
  setInterval(update, 1000);
}

// Navigation Tabs
function initNavTabs() {
  const tabButtons = document.querySelectorAll('.nav-tab-btn');
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');
      switchTab(targetTab);
    });
  });
}

function switchTab(tabId) {
  appState.activeTab = tabId;
  document.querySelectorAll('.nav-tab-btn').forEach(b => {
    b.classList.toggle('active', b.getAttribute('data-tab') === tabId);
  });
  document.querySelectorAll('.tab-pane').forEach(pane => {
    pane.classList.toggle('active', pane.id === `tab-${tabId}`);
  });
}

// ============================================================
// TAB 1: CAMERAS & STREAMS
// ============================================================
async function initCameras() {
  const container = document.getElementById('camerasGrid');
  try {
    const res = await fetch(`${API_BASE}/api/cameras`);
    if (res.ok) {
      const payload = await res.json();
      appState.cameras = Array.isArray(payload) ? payload : (payload.cameras || MOCK_CAMERAS);
    } else {
      appState.cameras = MOCK_CAMERAS;
    }
  } catch (e) {
    appState.cameras = MOCK_CAMERAS;
  }

  renderCameras(container);

  document.getElementById('refreshCamerasBtn').addEventListener('click', () => {
    initCameras();
  });
}

function renderCameras(container) {
  container.innerHTML = '';
  appState.cameras.forEach(cam => {
    const tile = document.createElement('div');
    tile.className = 'camera-tile';
    tile.id = `tile-${cam.id}`;

    const isLive = cam.status === 'live';
    const statusClass = isLive ? 'live' : 'no-signal';
    const statusText = isLive ? 'LIVE' : 'NO SIGNAL';

    tile.innerHTML = `
      <div class="camera-tile-header">
        <div class="camera-name-group">
          <div class="camera-name">${escapeHTML(cam.name)}</div>
          <span class="camera-level-badge">Floor ${cam.level || 1} · ${escapeHTML(cam.kind || 'cctv')}</span>
        </div>
        <div class="status-pill ${statusClass}">
          <span class="status-dot ${isLive ? 'pulsing' : ''}"></span>
          <span>${statusText}</span>
        </div>
      </div>
      <div class="camera-viewport" onclick="openCameraFullscreen('${cam.id}')" title="Click to open fullscreen">
        ${isLive ? `
          <img id="img-${cam.id}" src="${API_BASE}/api/cameras/${cam.id}/mjpeg?t=${Date.now()}" alt="${escapeHTML(cam.name)}" onerror="handleCameraStreamFallback(this, '${escapeHTML(cam.name)}')">
        ` : `
          <div class="camera-offline-placeholder">
            <svg fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
            <div>Camera Stream Offline</div>
          </div>
        `}
        <div class="camera-overlay-info">
          <span>FPS: <strong id="fps-${cam.id}">${cam.fps || 0}</strong></span>
          <span>${cam.id.toUpperCase()}</span>
        </div>
      </div>
      <div class="camera-source-bar" style="display:flex;gap:8px;padding:8px 12px;border-top:1px solid #1e293b;align-items:center;">
        <select id="src-${cam.id}" style="flex:1;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:4px 8px;font-size:12px;">
          <option value="file:videos/01_gate_pov.mp4">Demo Video 01 (Gate POV)</option>
          <option value="file:videos/02_wrong_floor.mp4">Demo Video 02 (Wrong Floor)</option>
          <option value="file:videos/03_shelf.mp4">Demo Video 03 (Shelf)</option>
          <option value="file:videos/04_real_warehouse.mp4">Demo Video 04 (Real Warehouse)</option>
          <option value="webcam:0">Live Webcam (0)</option>
          <option value="push">Phone / POV Push (/m)</option>
        </select>
        <button onclick="switchCameraSource('${cam.id}')" style="background:#0284c7;color:#fff;border:none;border-radius:6px;padding:5px 10px;font-size:12px;cursor:pointer;font-weight:600;">Switch</button>
        <button onclick="openCameraFullscreen('${cam.id}')" title="Fullscreen" style="background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:5px 9px;font-size:12px;cursor:pointer;font-weight:600;">&#x26F6;</button>
      </div>
    `;
    container.appendChild(tile);
  });
}

window.switchCameraSource = async function(camId) {
  const sel = document.getElementById(`src-${camId}`);
  if (!sel) return;
  try {
    const res = await fetch(`${API_BASE}/api/cameras/${camId}/source`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: sel.value }),
    });
    if (res.ok) {
      await initCameras();
    }
  } catch (e) {
    console.error('Switch source failed', e);
  }
};

window.openCameraFullscreen = function(camId) {
  const modal = document.getElementById('cameraFullscreenModal');
  const title = document.getElementById('cameraFullscreenTitle');
  const meta = document.getElementById('cameraFullscreenMeta');
  const img = document.getElementById('cameraFullscreenImg');
  if (!modal || !img) return;

  const cam = (appState.cameras || []).find(c => c.id === camId);
  if (title) title.textContent = cam ? cam.name : camId;
  if (meta) meta.textContent = cam ? `Floor ${cam.level || 1} · ${cam.kind || 'cctv'} · ${cam.id.toUpperCase()}` : camId;
  img.src = `${API_BASE}/api/cameras/${camId}/mjpeg?t=${Date.now()}`;
  img.onerror = () => handleCameraStreamFallback(img, cam ? cam.name : camId);
  modal.classList.add('active');
};

window.closeCameraFullscreen = function() {
  const modal = document.getElementById('cameraFullscreenModal');
  const img = document.getElementById('cameraFullscreenImg');
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  }
  if (img) {
    img.onerror = null;
    img.src = '';
  }
  if (modal) modal.classList.remove('active');
};

document.addEventListener('DOMContentLoaded', () => {
  const closeBtn = document.getElementById('closeCameraFullscreenBtn');
  const nativeBtn = document.getElementById('cameraNativeFullscreenBtn');
  const modal = document.getElementById('cameraFullscreenModal');
  const dialog = document.getElementById('cameraFullscreenDialog');

  if (closeBtn) closeBtn.addEventListener('click', window.closeCameraFullscreen);
  if (nativeBtn && dialog) {
    nativeBtn.addEventListener('click', () => {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      } else if (dialog.requestFullscreen) {
        dialog.requestFullscreen().catch(() => {});
      }
    });
  }
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) window.closeCameraFullscreen();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('active')) {
      window.closeCameraFullscreen();
    }
  });
});

window.handleCameraStreamFallback = function(imgEl, camName) {
  imgEl.onerror = null;
  // Render simulated fallback graphic with time and camera label
  imgEl.src = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="%230f172a"/><circle cx="320" cy="180" r="40" fill="%231e293b"/><text x="320" y="185" fill="%2394a3b8" font-family="monospace" font-size="16" text-anchor="middle">STREAM SIMULATION</text><text x="320" y="220" fill="%2364748b" font-family="sans-serif" font-size="14" text-anchor="middle">${camName}</text></svg>`;
};

// ============================================================
// TAB 2: ALERTS & REAL-TIME SSE
// ============================================================
async function initAlerts() {
  const listEl = document.getElementById('alertsList');
  const typeFilter = document.getElementById('alertTypeFilter');
  const statusFilter = document.getElementById('alertStatusFilter');

  try {
    const res = await fetch(`${API_BASE}/api/alerts`);
    if (res.ok) {
      const data = await res.json();
      appState.alerts = Array.isArray(data) ? data : (data.alerts || localAlerts);
    } else {
      appState.alerts = localAlerts;
    }
  } catch (e) {
    appState.alerts = localAlerts;
  }

  renderAlerts();

  typeFilter.addEventListener('change', renderAlerts);
  statusFilter.addEventListener('change', renderAlerts);
  document.getElementById('refreshAlertsBtn').addEventListener('click', initAlerts);

  // Modal handlers
  document.getElementById('closeResolveModalBtn').addEventListener('click', () => {
    document.getElementById('resolveAlertModal').classList.remove('active');
  });
  document.getElementById('cancelResolveBtn').addEventListener('click', () => {
    document.getElementById('resolveAlertModal').classList.remove('active');
  });
  document.getElementById('confirmResolveBtn').addEventListener('click', handleConfirmResolve);
}

function renderAlerts() {
  const listEl = document.getElementById('alertsList');
  const typeFilter = document.getElementById('alertTypeFilter').value;
  const statusFilter = document.getElementById('alertStatusFilter').value;

  const filtered = appState.alerts.filter(a => {
    if (typeFilter !== 'all' && a.type !== typeFilter) return false;
    if (statusFilter !== 'all' && a.status !== statusFilter) return false;
    return true;
  });

  const badge = document.getElementById('alertsBadgeCount');
  const openCount = appState.alerts.filter(a => a.status === 'open').length;
  badge.textContent = openCount;
  badge.style.display = openCount > 0 ? 'inline-block' : 'none';

  listEl.innerHTML = '';
  if (filtered.length === 0) {
    listEl.innerHTML = `<div style="padding: 30px; text-align: center; color: var(--text-dim); background: var(--bg-secondary); border-radius: 8px;">No alerts matching current filters.</div>`;
    return;
  }

  filtered.forEach(alert => {
    const card = document.createElement('div');
    card.className = `alert-card type-${alert.type}`;
    card.id = `alert-${alert.id}`;

    const isResolved = alert.status === 'resolved';

    card.innerHTML = `
      <img src="${alert.snapshot_path || alert.snapshot || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="75"><rect width="100" height="75" fill="%231e293b"/></svg>'}" class="alert-snapshot" alt="Snapshot" onclick="showSnapshotModal('${alert.snapshot_path || ''}')">
      <div class="alert-details">
        <div class="alert-meta">
          <span class="alert-type-tag ${alert.type === 'wrong_floor' || alert.type === 'wrong_shelf' ? '' : 'warning'}">${alert.type.replace('_', ' ')}</span>
          <span class="status-pill ${isResolved ? 'success' : 'danger'}">${alert.status}</span>
          <span class="alert-time">${alert.created_at || 'Just now'}</span>
        </div>
        <div class="alert-message">${escapeHTML(alert.message)}</div>
        <div class="alert-carton-tag">Carton: ${escapeHTML(alert.carton_code || alert.carton_id || 'UNKNOWN')}</div>
      </div>
      <div class="alert-actions">
        ${!isResolved ? `
          <button class="btn btn-success btn-sm" onclick="openResolveModal('${alert.id}')">Resolve</button>
          <button class="btn btn-outline btn-sm" onclick="openResolveModal('${alert.id}', true)">Change Dest</button>
        ` : `
          <span style="font-size: 11px; color: var(--color-green);">✓ Resolved (${escapeHTML(alert.resolved_note || 'Closed')})</span>
        `}
      </div>
    `;
    listEl.appendChild(card);
  });
}

function initSSEAlerts() {
  try {
    const eventSource = new EventSource(`${API_BASE}/api/alerts/stream`);
    eventSource.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data);
        handleIncomingAlert(payload);
      } catch (err) {
        console.warn('Failed to parse SSE alert:', err);
      }
    };
    eventSource.onerror = () => {
      // Reconnection handled automatically by browser EventSource
    };
  } catch (e) {
    console.log('SSE not available on current origin, operating with local state');
  }
}

function handleIncomingAlert(alert) {
  // Add to top of list
  appState.alerts.unshift(alert);
  renderAlerts();

  // Slide-in Toast notification
  showToast(alert);

  // Trigger Shelf Grid animation if alert provides target shelf lights
  if (alert.shelf_light_events && Array.isArray(alert.shelf_light_events)) {
    alert.shelf_light_events.forEach(ev => {
      const stateMap = {
        'blink': 'pulse-blue',
        'blink_red': 'pulse-red',
        'ack': 'flash-green',
        'off': 'off'
      };
      setVirtualShelfState(ev.shelf, stateMap[ev.cmd] || 'pulse-red', 25);
    });
  }

  // Voice speech announcement
  if (document.getElementById('amberSpeakToggle').checked && window.speechSynthesis) {
    speakText(`Alert: ${alert.message}`);
  }
}

function showToast(alert) {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  const isDanger = alert.type === 'wrong_floor' || alert.type === 'wrong_shelf';
  toast.className = `toast ${isDanger ? 'danger' : ''}`;

  toast.innerHTML = `
    <img src="${alert.snapshot_path || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="50" height="50"><rect width="50" height="50" fill="%23334155"/></svg>'}" class="toast-thumb">
    <div class="toast-content">
      <div class="toast-title">${alert.type.replace('_', ' ')}</div>
      <div class="toast-msg">${escapeHTML(alert.message)}</div>
      <div class="toast-time">Just now</div>
    </div>
  `;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 400);
  }, 7000);
}

window.openResolveModal = function(alertId, isChangeDest = false) {
  document.getElementById('resolveAlertId').value = alertId;
  document.getElementById('resolveNoteInput').value = isChangeDest ? 'Rerouted destination per warehouse supervisor' : 'Carton corrected and moved to proper location';
  document.getElementById('resolveAlertModal').classList.add('active');
};

async function handleConfirmResolve() {
  const alertId = document.getElementById('resolveAlertId').value;
  const note = document.getElementById('resolveNoteInput').value;
  const newShelf = document.getElementById('resolveNewShelfSelect').value;

  try {
    await fetch(`${API_BASE}/api/alerts/${alertId}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note: note, new_dest_shelf_id: newShelf || null })
    });
  } catch (e) {
    console.log('Resolving locally');
  }

  // Local update
  const target = appState.alerts.find(a => a.id == alertId);
  if (target) {
    target.status = 'resolved';
    target.resolved_note = note;
  }
  document.getElementById('resolveAlertModal').classList.remove('active');
  renderAlerts();
  showToast({
    type: 'success',
    message: `Alert ${alertId} resolved. Shelf lights cleared.`,
    created_at: 'Now'
  });
}

// ============================================================
// TAB 3: CARTONS INVENTORY & TIMELINE
// ============================================================
async function initCartons() {
  const tbody = document.getElementById('cartonsTableBody');
  const searchInput = document.getElementById('cartonSearchInput');

  try {
    const res = await fetch(`${API_BASE}/api/cartons`);
    if (res.ok) {
      const data = await res.json();
      appState.cartons = Array.isArray(data) ? data : (data.cartons || MOCK_CARTONS);
    } else {
      appState.cartons = MOCK_CARTONS;
    }
  } catch (e) {
    appState.cartons = MOCK_CARTONS;
  }

  renderCartonsTable(appState.cartons);

  searchInput.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase().trim();
    const filtered = appState.cartons.filter(c =>
      c.label_code.toLowerCase().includes(q) ||
      c.item_name.toLowerCase().includes(q) ||
      (c.po_number && c.po_number.toLowerCase().includes(q))
    );
    renderCartonsTable(filtered);
  });

  // Timeline modal close
  document.getElementById('closeTimelineModalBtn').addEventListener('click', () => {
    document.getElementById('timelineModal').classList.remove('active');
  });
}

function renderCartonsTable(cartons) {
  const tbody = document.getElementById('cartonsTableBody');
  tbody.innerHTML = '';

  if (cartons.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-dim); padding: 30px;">No cartons found.</td></tr>`;
    return;
  }

  cartons.forEach(c => {
    const tr = document.createElement('tr');
    const statusMap = {
      'stored': 'success',
      'in_transit': 'warning',
      'received': 'warning',
      'misplaced': 'danger',
      'damaged': 'danger'
    };
    const pillClass = statusMap[c.status] || 'warning';
    const shelfCode = c.dest_shelf || c.dest_shelf_code || 'TBD';
    const lastSeen = c.last_seen_shelf
      ? `${c.last_seen_shelf} (${c.last_seen_at || 'Just now'})`
      : (c.last_seen_camera
          ? `${c.last_seen_camera} (${c.last_seen_at || 'Just now'})`
          : (c.last_seen_at || 'N/A'));

    tr.innerHTML = `
      <td class="code-cell">${escapeHTML(c.label_code)}</td>
      <td><strong>${escapeHTML(c.item_name)}</strong></td>
      <td style="font-family: var(--font-mono); color: var(--text-muted);">${escapeHTML(c.po_number || 'N/A')}</td>
      <td>Floor ${c.dest_level} · <strong style="color: var(--color-blue);">${escapeHTML(shelfCode)}</strong></td>
      <td><span class="status-pill ${pillClass}">${c.status}</span></td>
      <td>${escapeHTML(lastSeen)}</td>
      <td>
        <button class="btn btn-outline btn-sm" onclick="openCartonTimeline('${c.label_code}')">Timeline</button>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

window.openCartonTimeline = async function(code) {
  const modal = document.getElementById('timelineModal');
  const title = document.getElementById('timelineModalTitle');
  const chain = document.getElementById('timelineChainContainer');

  title.textContent = `Carton Sighting Timeline — ${code}`;
  chain.innerHTML = '<div style="color: var(--text-muted); padding: 20px;">Loading sighting breadcrumbs...</div>';
  modal.classList.add('active');

  let sightings = [];
  try {
    const res = await fetch(`${API_BASE}/api/cartons/${code}/timeline`);
    if (res.ok) {
      const data = await res.json();
      sightings = Array.isArray(data) ? data : (data.sightings || []);
    }
  } catch (e) {}

  if (!sightings || sightings.length === 0) {
    // Generate logical timeline stages for demo
    sightings = [
      { camera_name: 'Gate 1 Entrance', level: 1, source: 'cctv', seen_at: '14:02:11', snapshot_path: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120"><rect width="200" height="120" fill="%231e293b"/><text x="100" y="65" fill="%23f59e0b" font-family="sans-serif" font-size="14" text-anchor="middle">Gate Sighting</text></svg>' },
      { camera_name: 'Hoist Lower Deck', level: 1, source: 'cctv', seen_at: '14:08:44', snapshot_path: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120"><rect width="200" height="120" fill="%231e293b"/><text x="100" y="65" fill="%233b82f6" font-family="sans-serif" font-size="14" text-anchor="middle">Hoist Transfer</text></svg>' },
      { camera_name: 'Floor 2 Hoist Landing', level: 2, source: 'cctv', seen_at: '14:14:02', snapshot_path: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120"><rect width="200" height="120" fill="%231e293b"/><text x="100" y="65" fill="%2310b981" font-family="sans-serif" font-size="14" text-anchor="middle">Floor Landing</text></svg>' },
      { camera_name: 'Aisle L2-B Storage', level: 2, shelf: 'L2-B2', source: 'cctv', seen_at: '14:19:30', snapshot_path: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120"><rect width="200" height="120" fill="%231e293b"/><text x="100" y="65" fill="%2310b981" font-family="sans-serif" font-size="14" text-anchor="middle">Shelf Put-Away</text></svg>' }
    ];
  }

  chain.innerHTML = '';
  sightings.forEach((s, idx) => {
    const isLast = idx === sightings.length - 1;
    const step = document.createElement('div');
    step.className = `timeline-step ${isLast ? 'completed' : ''}`;
    const cam = s.camera_name || s.camera_id || 'Camera Sighting';
    const shelf = s.shelf || s.shelf_id || '';
    const snap = s.snapshot_path || 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120"><rect width="200" height="120" fill="%231e293b"/><text x="100" y="65" fill="%2394a3b8" font-family="sans-serif" font-size="14" text-anchor="middle">Sighting Frame</text></svg>';

    step.innerHTML = `
      <div class="timeline-step-dot"></div>
      <div class="timeline-card">
        <img src="${snap}" class="timeline-img" alt="Sighting Frame">
        <div style="flex: 1;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <strong style="font-size: 14px; color: var(--text-main);">${escapeHTML(cam)}</strong>
            <span style="font-family: var(--font-mono); font-size: 12px; color: var(--text-dim);">${escapeHTML(s.seen_at || 'Just now')}</span>
          </div>
          <div style="font-size: 12.5px; color: var(--text-muted); line-height: 1.5;">
            Floor: <strong>${s.level || 1}</strong> ${shelf ? `· Shelf: <strong style="color: var(--color-blue);">${escapeHTML(shelf)}</strong>` : ''}<br>
            Detection Source: <span style="text-transform: uppercase; font-size: 11px; background: rgba(255,255,255,0.08); padding: 1px 6px; border-radius: 4px;">${escapeHTML(s.source || 'cctv')}</span>
          </div>
        </div>
      </div>
    `;
    chain.appendChild(step);
  });
};

// ============================================================
// TAB 4: RECEIVE DELIVERIES
// ============================================================
async function initReceive() {
  const select = document.getElementById('deliverySelect');
  const metaCard = document.getElementById('deliveryMetaCard');
  const printBtn = document.getElementById('printLabelsBtn');
  const markBtn = document.getElementById('markReceivedBtn');

  try {
    const res = await fetch(`${API_BASE}/api/deliveries`);
    if (res.ok) {
      appState.deliveries = await res.json();
    } else {
      appState.deliveries = MOCK_DELIVERIES;
    }
  } catch (e) {
    appState.deliveries = MOCK_DELIVERIES;
  }

  select.innerHTML = '';
  appState.deliveries.forEach(d => {
    const opt = document.createElement('option');
    opt.value = d.id;
    opt.textContent = `${d.id} — ${d.event_name || 'Delivery'}`;
    select.appendChild(opt);
  });

  select.addEventListener('change', () => {
    appState.selectedDeliveryId = select.value;
    updateReceiveView();
  });

  printBtn.addEventListener('click', (e) => {
    e.preventDefault();
    const delId = appState.selectedDeliveryId;
    window.open(`${API_BASE}/api/labels/cartons.pdf?delivery_id=${delId}`, '_blank');
  });

  markBtn.addEventListener('click', async () => {
    const delId = appState.selectedDeliveryId;
    markBtn.textContent = 'Processing...';
    try {
      await fetch(`${API_BASE}/api/deliveries/${delId}/receive`, { method: 'POST' });
    } catch (e) {}

    markBtn.textContent = '✅ Marked Received';
    showToast({
      type: 'success',
      message: `Delivery ${delId} marked as received at Gate.`,
      created_at: 'Now'
    });
    setTimeout(() => {
      markBtn.textContent = '✅ Mark Received (Gate In)';
    }, 2500);
  });

  updateReceiveView();
}

function updateReceiveView() {
  const current = appState.deliveries.find(d => d.id === appState.selectedDeliveryId) || appState.deliveries[0];
  if (!current) return;

  const metaCard = document.getElementById('deliveryMetaCard');
  metaCard.innerHTML = `
    <div>Supplier: <strong style="color: var(--text-main);">${escapeHTML(current.supplier || 'Scheduled Intake')}</strong></div>
    <div>Date: <strong style="color: var(--text-main);">${escapeHTML(current.date || 'Today')}</strong></div>
    <div>Gate: <strong style="color: var(--text-main);">${escapeHTML(current.gate || 'Gate 1 North')}</strong></div>
    <div>Intake Status: <span class="status-pill ${current.status === 'received' ? 'success' : 'warning'}" style="font-size: 11px; padding: 2px 6px;">${current.status}</span></div>
  `;

  const cartonsList = current.expected || current.cartons || [];
  document.getElementById('manifestSummaryBadge').textContent = `${cartonsList.length} Cartons Expected`;

  const tbody = document.getElementById('receiveManifestBody');
  tbody.innerHTML = '';
  cartonsList.forEach(code => {
    const carton = appState.cartons.find(c => c.label_code === code) || {
      label_code: code,
      item_name: 'Scheduled Inventory Carton',
      dest_level: 2,
      dest_shelf: 'L2-B2',
      status: (current.seen && current.seen.includes(code)) ? 'received' : 'pending'
    };
    const shelfCode = carton.dest_shelf || carton.dest_shelf_code || 'TBD';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="code-cell">${escapeHTML(carton.label_code)}</td>
      <td>${escapeHTML(carton.item_name)}</td>
      <td>Floor ${carton.dest_level} · <strong style="color: var(--color-blue);">${escapeHTML(shelfCode)}</strong></td>
      <td><span class="status-pill ${carton.status === 'stored' ? 'success' : 'warning'}">${carton.status}</span></td>
    `;
    tbody.appendChild(tr);
  });
}

// ============================================================
// TAB 5: FIND & VIRTUAL SHELF GRID
// ============================================================
function initFindAndGrid() {
  const input = document.getElementById('findSearchInput');
  const submitBtn = document.getElementById('findSubmitBtn');
  const micBtn = document.getElementById('findMicBtn');

  submitBtn.addEventListener('click', () => executeFind(input.value));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') executeFind(input.value);
  });

  // Web Speech API for Search
  if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = 'en-US';

    micBtn.addEventListener('click', () => {
      if (appState.isRecognizing) {
        recognition.stop();
        micBtn.classList.remove('active');
        appState.isRecognizing = false;
      } else {
        recognition.start();
        micBtn.classList.add('active');
        appState.isRecognizing = true;
      }
    });

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      input.value = transcript;
      executeFind(transcript);
    };

    recognition.onend = () => {
      micBtn.classList.remove('active');
      appState.isRecognizing = false;
    };
  } else {
    micBtn.title = 'Speech recognition not supported on this browser';
  }

  // Virtual shelf clicks to test
  document.querySelectorAll('.shelf-slot').forEach(slot => {
    slot.addEventListener('click', () => {
      const code = slot.getAttribute('data-shelf');
      setVirtualShelfState(code, 'pulse-blue', 10);
      showToast({
        type: 'info',
        message: `Testing shelf beacon for ${code}`,
        created_at: 'Now'
      });
    });
  });

  // Test grid blink
  document.getElementById('testBlinkAllBtn').addEventListener('click', () => {
    setVirtualShelfState('L2-B2', 'pulse-blue', 8);
    setVirtualShelfState('L3-A1', 'pulse-red', 8);
    setVirtualShelfState('L2-B3', 'flash-green', 4);
  });
}

async function executeFind(query) {
  if (!query || !query.trim()) return;
  const container = document.getElementById('findResultsContainer');
  const list = document.getElementById('findResultsList');
  container.style.display = 'block';
  list.innerHTML = '<div style="color: var(--text-muted); padding: 10px;">Searching inventory records...</div>';

  let results = [];
  try {
    const res = await fetch(`${API_BASE}/api/find?q=${encodeURIComponent(query)}`);
    if (res.ok) {
      const data = await res.json();
      if (data && data.answer && Array.isArray(data.answer.matches)) {
        results = data.answer.matches;
      } else if (Array.isArray(data)) {
        results = data;
      }
    }
  } catch (e) {}

  if (!results || results.length === 0) {
    const q = query.toLowerCase();
    results = appState.cartons.filter(c =>
      c.label_code.toLowerCase().includes(q) ||
      c.item_name.toLowerCase().includes(q) ||
      (c.po_number && c.po_number.toLowerCase().includes(q))
    );
  }

  list.innerHTML = '';
  if (results.length === 0) {
    list.innerHTML = `<div style="color: var(--text-dim); padding: 14px;">No items matching "${escapeHTML(query)}".</div>`;
    return;
  }

  results.forEach(item => {
    const card = document.createElement('div');
    card.className = 'card';
    card.style.display = 'flex';
    card.style.flexDirection = 'column';
    card.style.gap = '10px';

    const shelf = item.dest_shelf || item.dest_shelf_code || 'TBD';

    card.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: flex-start;">
        <div>
          <span class="code-cell" style="font-size: 16px;">${escapeHTML(item.label_code)}</span>
          <div style="font-weight: 700; font-size: 14px; margin-top: 2px;">${escapeHTML(item.item_name)}</div>
        </div>
        <span class="status-pill ${item.status === 'stored' ? 'success' : 'warning'}">${item.status}</span>
      </div>
      <div style="font-size: 12.5px; color: var(--text-muted); line-height: 1.5;">
        Destination: <strong>Floor ${item.dest_level} · Shelf ${escapeHTML(shelf)}</strong><br>
        Last Seen: ${escapeHTML(item.last_seen_camera || 'Gate')} (${escapeHTML(item.last_seen_at || 'Recently')})
      </div>
      <button class="btn btn-primary" onclick="locateCarton('${item.label_code}', '${shelf}')">
        💡 Light It Up (Blink Shelf)
      </button>
    `;
    list.appendChild(card);
  });
}

window.locateCarton = async function(code, shelfCode) {
  // Call locate API
  try {
    await fetch(`${API_BASE}/api/cartons/${code}/locate`, { method: 'POST' });
  } catch (e) {}

  // Pulse Virtual Shelf Grid
  setVirtualShelfState(shelfCode, 'pulse-blue', 30);

  showToast({
    type: 'success',
    message: `Locating ${code}: Shelf light ${shelfCode} pulsing blue.`,
    created_at: 'Now'
  });

  if (document.getElementById('amberSpeakToggle').checked) {
    speakText(`Carton ${code} located. Shelf light ${shelfCode} is flashing blue.`);
  }
};

function setVirtualShelfState(shelfCode, stateClass, durationSec = 20) {
  const slot = document.getElementById(`shelf-${shelfCode}`);
  if (!slot) return;

  slot.classList.remove('pulse-blue', 'pulse-red', 'flash-green');
  if (stateClass !== 'off') {
    slot.classList.add(stateClass);
    if (durationSec > 0) {
      setTimeout(() => {
        slot.classList.remove(stateClass);
      }, durationSec * 1000);
    }
  }
}

// ============================================================
// GLOBAL AMBER AI CHAT PANEL
// ============================================================
function initAmberPanel() {
  const form = document.getElementById('amberChatForm');
  const input = document.getElementById('amberChatInput');
  const micBtn = document.getElementById('amberMicBtn');

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const query = input.value.trim();
    if (query) {
      sendAmberMessage(query);
      input.value = '';
    }
  });

  // Speech Recognition for Amber
  if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = 'en-US';

    micBtn.addEventListener('click', () => {
      if (appState.isRecognizing) {
        recognition.stop();
        micBtn.classList.remove('active');
        appState.isRecognizing = false;
      } else {
        recognition.start();
        micBtn.classList.add('active');
        appState.isRecognizing = true;
      }
    });

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      input.value = transcript;
      sendAmberMessage(transcript);
    };

    recognition.onend = () => {
      micBtn.classList.remove('active');
      appState.isRecognizing = false;
    };
  }
}

async function sendAmberMessage(text, confirm = false) {
  appendChatMessage('user', text);

  // Send request to Amber backend
  try {
    const res = await fetch(`${API_BASE}/api/amber/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text, confirm: confirm })
    });

    if (res.ok) {
      const data = await res.json();
      appendChatMessage('amber', data.reply, data.tool_calls, data.needs_confirmation, data.prompt);
      if (document.getElementById('amberSpeakToggle').checked) {
        speakText(data.reply);
      }
      return;
    }
  } catch (e) {
    console.log('Amber API offline, executing local conversational fallback');
  }

  // Offline intelligent rule-based Amber fallback
  handleOfflineAmberReply(text);
}

function handleOfflineAmberReply(text) {
  const t = text.toLowerCase();
  let reply = "I'm checking the warehouse registry.";
  let tool = null;
  let needsConfirm = false;

  if (t.includes('where') || t.includes('find') || t.includes('bv2401')) {
    tool = 'where_does_this_go(BV2401)';
    reply = 'Box BV2401 belongs on Floor 2, shelf L2-B2. It was last spotted on Floor 3.';
    setVirtualShelfState('L2-B2', 'pulse-blue', 20);
  } else if (t.includes('light') || t.includes('blink') || t.includes('locate')) {
    tool = 'find_carton(auto_locate=True)';
    reply = 'Pulsing shelf light L2-B2 in blue for the next 30 seconds.';
    setVirtualShelfState('L2-B2', 'pulse-blue', 30);
  } else if (t.includes('damage') || t.includes('crush') || t.includes('wet')) {
    tool = 'report_damage(BV2401)';
    needsConfirm = true;
    reply = 'I detected a damage report request for carton BV2401.';
  } else if (t.includes('delivery') || t.includes('del-2211')) {
    tool = 'delivery_status(DEL-2211)';
    reply = 'Delivery DEL-2211 expects 6 cartons. 5 are received at Gate 1; 1 is pending.';
  } else {
    reply = 'I am Amber. You can ask where cartons go, to light up shelves, or report damage.';
  }

  appendChatMessage('amber', reply, tool ? [tool] : null, needsConfirm, needsConfirm ? 'Confirm marking BV2401 as damaged?' : null);
  if (document.getElementById('amberSpeakToggle').checked) {
    speakText(reply);
  }
}

function appendChatMessage(sender, text, toolCalls = null, needsConfirmation = false, confirmPrompt = null) {
  const chatBody = document.getElementById('amberChatBody');
  const msg = document.createElement('div');
  msg.className = `chat-msg ${sender}`;

  let content = `<div>${escapeHTML(text)}</div>`;

  if (toolCalls && Array.isArray(toolCalls)) {
    toolCalls.forEach(tc => {
      content += `<div class="tool-badge">🔧 ${escapeHTML(typeof tc === 'string' ? tc : JSON.stringify(tc))}</div>`;
    });
  }

  if (needsConfirmation) {
    content += `
      <div class="confirmation-card">
        <p>${escapeHTML(confirmPrompt || 'Confirm this action?')}</p>
        <div class="confirmation-actions">
          <button class="btn btn-success btn-sm" onclick="sendAmberMessage('Confirmed', true)">Yes, Confirm</button>
          <button class="btn btn-outline btn-sm" onclick="appendChatMessage('amber', 'Action cancelled.')">Cancel</button>
        </div>
      </div>
    `;
  }

  msg.innerHTML = content;
  chatBody.appendChild(msg);
  chatBody.scrollTop = chatBody.scrollHeight;
}

function speakText(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.05;
  utterance.pitch = 1.0;
  window.speechSynthesis.speak(utterance);
}

// Utility: HTML escape
function escapeHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Live Shelf Grid Polling (Track 1 /api/devices/grid-state)
function initGridStatePolling() {
  const poll = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/devices/grid-state`);
      if (res.ok) {
        const data = await res.json();
        const shelves = data.shelves || {};
        for (const [shelfCode, info] of Object.entries(shelves)) {
          if (info && info.active) {
            const cmd = info.active.cmd;
            const stateMap = {
              'blink': 'pulse-blue',
              'blink_red': 'pulse-red',
              'ack': 'flash-green',
              'off': 'off'
            };
            setVirtualShelfState(shelfCode, stateMap[cmd] || 'pulse-blue', info.active.seconds || 20);
          }
        }
      }
    } catch (e) {}
  };
  poll();
  setInterval(poll, 3000);
}

// ============================================================
// WAREHOUSE MAP  (Tab 6)
// ============================================================

const SVG_NS = 'http://www.w3.org/2000/svg';

let _mapLayout = null;   // cached GET /api/map/layout result

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

function svgText(x, y, text, cls = '') {
  const t = svgEl('text', { x, y, class: cls });
  t.textContent = text;
  return t;
}

function drawZones(layout) {
  const g = document.getElementById('mapLayerZones');
  g.innerHTML = '';
  const palette = {
    'Gate / Laydown': { fill: '#334155', stroke: '#94a3b8' },
    'Floor 2 Store':  { fill: '#1e3a5f', stroke: '#3b82f6' },
    'Floor 3 Store':  { fill: '#1a3d2e', stroke: '#10b981' },
  };
  for (const zone of layout.zones) {
    const pal = palette[zone.label?.replace(' Storage','').trim()] ||
                palette[Object.keys(palette).find(k => zone.label?.includes(k.split('/')[0].trim()))] ||
                { fill: '#334155', stroke: '#94a3b8' };
    const rect = svgEl('rect', {
      x: zone.x, y: zone.y, width: zone.w, height: zone.h,
      fill: pal.fill, stroke: pal.stroke,
      'stroke-width': 1.5, rx: 10, 'fill-opacity': 0.4,
    });
    g.appendChild(rect);
    const lbl = svgEl('text', {
      x: zone.x + 10, y: zone.y + 20,
      class: 'zone-label',
    });
    lbl.textContent = zone.label || '';
    g.appendChild(lbl);
  }

  // Hoist connector (vertical shaft)
  const shaft = svgEl('rect', { x: 295, y: 100, width: 50, height: 400, fill: '#1e293b', stroke: '#475569', 'stroke-width': 1, rx: 4, 'fill-opacity': 0.7 });
  g.appendChild(shaft);
  const hLbl = svgEl('text', { x: 320, y: 300, 'text-anchor': 'middle', 'fill': '#64748b', 'font-size': 11, transform: 'rotate(-90,320,300)', 'font-family': 'sans-serif' });
  hLbl.textContent = 'HOIST / LIFT';
  g.appendChild(hLbl);

  // Gate lane
  const lane = svgEl('rect', { x: 80, y: 440, width: 200, height: 120, fill: '#1e293b', stroke: '#475569', 'stroke-width': 1, rx: 6, 'fill-opacity': 0.6 });
  g.appendChild(lane);
  const gLbl = svgEl('text', { x: 180, y: 465, 'text-anchor': 'middle', 'fill': '#94a3b8', 'font-size': 11, 'font-family': 'sans-serif' });
  gLbl.textContent = 'GATE / LAYDOWN (L0)';
  g.appendChild(gLbl);
}

function drawNodes(layout) {
  const g = document.getElementById('mapLayerNodes');
  g.innerHTML = '';

  // Shelves
  for (const shelf of layout.shelves) {
    const hasCartons = shelf.cartons.length > 0;
    const misplacedCount = shelf.cartons.filter(c => c.status === 'misplaced').length;
    const fill = misplacedCount > 0 ? '#7f1d1d' : hasCartons ? '#1e3a5f' : '#1e293b';
    const stroke = misplacedCount > 0 ? '#ef4444' : '#3b82f6';

    const grp = svgEl('g', { class: 'shelf-node', 'data-shelf': shelf.code, style: 'cursor:pointer' });
    grp.appendChild(svgEl('rect', { x: shelf.cx - 32, y: shelf.cy - 18, width: 64, height: 36, fill, stroke, 'stroke-width': 1.5, rx: 5 }));
    const code = svgEl('text', { x: shelf.cx, y: shelf.cy - 2, 'text-anchor': 'middle', 'font-size': 10, fill: '#f8fafc', 'font-family': 'sans-serif', 'font-weight': '700' });
    code.textContent = shelf.code;
    grp.appendChild(code);
    const sub = svgEl('text', { x: shelf.cx, y: shelf.cy + 11, 'text-anchor': 'middle', 'font-size': 9, fill: '#94a3b8', 'font-family': 'sans-serif' });
    sub.textContent = `${shelf.cartons.length} box${shelf.cartons.length !== 1 ? 'es' : ''}`;
    grp.appendChild(sub);

    // Tooltip on hover
    grp.addEventListener('mouseenter', e => showMapTooltip(shelf, e));
    grp.addEventListener('mouseleave', hideMapTooltip);
    g.appendChild(grp);
  }

  // Cameras
  for (const cam of layout.cameras) {
    const grp = svgEl('g', { class: 'camera-node' });
    grp.appendChild(svgEl('circle', { cx: cam.cx, cy: cam.cy, r: 10, fill: '#78350f', stroke: '#f59e0b', 'stroke-width': 1.5 }));
    const icon = svgEl('text', { x: cam.cx, y: cam.cy + 4, 'text-anchor': 'middle', 'font-size': 10, 'font-family': 'sans-serif' });
    icon.textContent = '📷';
    grp.appendChild(icon);
    const lbl = svgEl('text', { x: cam.cx, y: cam.cy + 22, 'text-anchor': 'middle', 'font-size': 9, fill: '#94a3b8', 'font-family': 'sans-serif' });
    lbl.textContent = cam.kind.toUpperCase();
    grp.appendChild(lbl);
    g.appendChild(grp);
  }

  // Gate node
  const gate = layout.nodes?.gate;
  if (gate) {
    const grp = svgEl('g', { class: 'gate-node' });
    grp.appendChild(svgEl('polygon', { points: `${gate.cx},${gate.cy - 14} ${gate.cx + 14},${gate.cy + 10} ${gate.cx - 14},${gate.cy + 10}`, fill: '#292524', stroke: '#f59e0b', 'stroke-width': 1.5 }));
    const lbl = svgEl('text', { x: gate.cx, y: gate.cy + 25, 'text-anchor': 'middle', 'font-size': 9, fill: '#f59e0b', 'font-family': 'sans-serif', 'font-weight': '700' });
    lbl.textContent = gate.label || 'Gate';
    grp.appendChild(lbl);
    g.appendChild(grp);
  }

  // Hoist node
  const hoist = layout.nodes?.hoist;
  if (hoist) {
    const grp = svgEl('g');
    grp.appendChild(svgEl('rect', { x: hoist.cx - 14, y: hoist.cy - 14, width: 28, height: 28, fill: '#312e81', stroke: '#818cf8', 'stroke-width': 1.5, rx: 4 }));
    const lbl = svgEl('text', { x: hoist.cx, y: hoist.cy + 4, 'text-anchor': 'middle', 'font-size': 9, fill: '#c7d2fe', 'font-family': 'sans-serif' });
    lbl.textContent = '⬆';
    grp.appendChild(lbl);
    g.appendChild(grp);
  }
}

let _tooltip = null;
function showMapTooltip(shelf, evt) {
  hideMapTooltip();
  const svg = document.getElementById('warehouseMapSvg');
  const grp = svgEl('g', { class: 'node-tooltip', id: 'svgTooltip' });
  const lines = [`Shelf ${shelf.code}`, ...shelf.cartons.map(c => `  ${c.label_code} · ${c.status}`)];
  const bw = 160, bh = lines.length * 14 + 10;
  let tx = shelf.cx + 16, ty = shelf.cy - bh / 2;
  grp.appendChild(svgEl('rect', { x: tx - 4, y: ty - 4, width: bw, height: bh + 4, fill: '#0f172a', stroke: '#475569', 'stroke-width': 1, rx: 4 }));
  lines.forEach((line, i) => {
    const t = svgEl('text', { x: tx + 4, y: ty + 11 + i * 14, 'font-size': 10, fill: i === 0 ? '#f8fafc' : '#94a3b8', 'font-family': 'sans-serif' });
    t.textContent = line;
    grp.appendChild(t);
  });
  document.getElementById('mapLayerLabels')?.appendChild(grp) || svg.appendChild(grp);
  _tooltip = grp;
}
function hideMapTooltip() {
  if (_tooltip) { _tooltip.remove(); _tooltip = null; }
}

function drawPath(nodes, color, markerEnd) {
  const g = document.getElementById('mapLayerPaths');
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i], b = nodes[i + 1];
    const mx = (a.cx + b.cx) / 2;
    const d = `M ${a.cx} ${a.cy} C ${mx} ${a.cy}, ${mx} ${b.cy}, ${b.cx} ${b.cy}`;
    const path = svgEl('path', {
      d, fill: 'none', stroke: color,
      'stroke-width': 2.5, 'stroke-linecap': 'round',
      class: 'path-segment map-path-anim',
      'marker-end': `url(#arrow-${markerEnd})`,
    });
    g.appendChild(path);
  }
}

function clearPaths() {
  document.getElementById('mapLayerPaths').innerHTML = '';
  document.getElementById('mapInfoPanel').style.display = 'none';
}

function showMapInfo(html) {
  const p = document.getElementById('mapInfoPanel');
  document.getElementById('mapInfoContent').innerHTML = html;
  p.style.display = 'block';
}

async function ensureMapLayout() {
  if (_mapLayout) return _mapLayout;
  try {
    const r = await fetch('/api/map/layout');
    _mapLayout = await r.json();
  } catch {
    _mapLayout = { zones: [], shelves: [], cameras: [], nodes: {} };
  }
  return _mapLayout;
}

async function initMap() {
  const layout = await ensureMapLayout();
  drawZones(layout);
  drawNodes(layout);
}

async function mapSearchCarton(code) {
  clearPaths();
  if (!code.trim()) return;
  try {
    const r = await fetch(`/api/map/carton/${encodeURIComponent(code.trim().toUpperCase())}`);
    if (!r.ok) {
      showMapInfo(`<span style="color:var(--color-red)">Carton <b>${code}</b> not found.</span>`);
      return;
    }
    const data = await r.json();
    if (data.path && data.path.length > 1) {
      drawPath(data.path, '#3b82f6', 'blue');
    }
    const statusColor = data.is_misplaced ? 'var(--color-red)' : (data.status === 'stored' ? 'var(--color-green)' : 'var(--color-amber)');
    showMapInfo(`
      <b>${data.label_code}</b> &mdash; ${data.item_name}<br>
      Status: <span style="color:${statusColor};font-weight:600">${data.status}</span><br>
      Destination: <b>${data.dest_shelf || '?'}</b> (Floor ${data.dest_level ?? '?'})<br>
      Last seen: Floor ${data.last_seen_level ?? '?'}
      ${data.is_misplaced ? '<br><span style="color:var(--color-red)">⚠ MISPLACED — route highlights correct path</span>' : ''}
    `);
    // Also highlight on nodes
    if (data.dest_shelf) {
      const node = document.querySelector(`[data-shelf="${data.dest_shelf}"]`);
      if (node) {
        const rect = node.querySelector('rect');
        if (rect) { rect.setAttribute('stroke', '#3b82f6'); rect.setAttribute('stroke-width', 3); }
      }
    }
  } catch (err) {
    showMapInfo(`<span style="color:var(--color-red)">Error: ${err.message}</span>`);
  }
}

async function mapShowMisplaced() {
  clearPaths();
  const layout = await ensureMapLayout();
  try {
    const r = await fetch('/api/map/misplaced');
    const data = await r.json();
    if (data.count === 0) {
      showMapInfo('<span style="color:var(--color-green)">✓ No misplaced cartons at this time.</span>');
      return;
    }
    let html = `<b style="color:var(--color-red)">${data.count} misplaced carton${data.count > 1 ? 's' : ''}</b><br><br>`;
    for (const item of data.misplaced) {
      if (item.wrong_node && item.correct_node) {
        drawPath([item.wrong_node, item.correct_node], '#ef4444', 'red');
        // Green dot at correct destination
        const g = document.getElementById('mapLayerPaths');
        g.appendChild(svgEl('circle', { cx: item.correct_node.cx, cy: item.correct_node.cy, r: 8, fill: '#10b981', 'fill-opacity': 0.4, stroke: '#10b981', 'stroke-width': 2 }));
      }
      html += `<b>${item.label_code}</b> &mdash; ${item.item_name}<br>`;
      html += `&nbsp;&nbsp;Alert: ${item.alert_type.replace('_', ' ')} &rarr; correct shelf: <b>${item.dest_shelf}</b><br>`;
      html += `&nbsp;&nbsp;<i style="color:var(--text-muted)">${item.alert_message}</i><br><br>`;
    }
    showMapInfo(html);
  } catch (err) {
    showMapInfo(`<span style="color:var(--color-red)">Error loading misplaced data: ${err.message}</span>`);
  }
}

function initWarehouseMap() {
  // Wire up buttons
  document.getElementById('mapSearchBtn')?.addEventListener('click', () => {
    mapSearchCarton(document.getElementById('mapSearchInput').value);
  });
  document.getElementById('mapSearchInput')?.addEventListener('keydown', e => {
    if (e.key === 'Enter') mapSearchCarton(e.target.value);
  });
  document.getElementById('mapShowMisplacedBtn')?.addEventListener('click', mapShowMisplaced);
  document.getElementById('mapClearBtn')?.addEventListener('click', () => {
    clearPaths();
    // Re-draw nodes to reset stroke
    ensureMapLayout().then(layout => drawNodes(layout));
  });

  // Lazy-load map when tab is first opened
  document.querySelectorAll('[data-tab="map"]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!_mapLayout) initMap();
    });
  });
}

// Hook into DOMContentLoaded — append to existing init
document.addEventListener('DOMContentLoaded', () => {
  initWarehouseMap();
});
