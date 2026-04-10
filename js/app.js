/**
 * app.js — Main application bootstrap (API-backed version)
 * Fetches all data from the FastAPI backend on startup,
 * then connects WebSocket for real-time agent events.
 */

document.addEventListener('DOMContentLoaded', async function () {
  console.log('[MedCore] Booting procurement agent dashboard (Python backend)...');

  // Show loading state
  _showLoader(true);

  try {
    // 1. Pull all data from FastAPI
    await syncAllData();

    // 2. Render all UI with live data
    renderInventoryTable();
    renderVendors();
    renderOrders();
    renderOverviewCharts();
    _buildRecentOrders();

    // 3. Connect WebSocket for real-time agent events
    initWebSocket();

    console.log('[MedCore] Dashboard ready ✅ (Python backend connected)');
    addConsoleLog('🟢 MedCore dashboard connected to Python backend', 'system');
    addConsoleLog(`📦 Monitoring ${window.inventoryData.length} items across 3 categories`, 'system');

  } catch (err) {
    console.error('[MedCore] Backend unreachable:', err);
    _showOfflineBanner();
    addConsoleLog('⚠️ Python backend unreachable — running in offline mode', 'warning');
    // Fallback: use whatever seed data is still in the global vars (from data.js if present)
    renderInventoryTable();
    renderVendors();
    renderOrders();
    renderOverviewCharts();
    _buildRecentOrders();
  } finally {
    _showLoader(false);
  }
});

/* ──────────────────────────────────── KPI UPDATER ─────────────── */
window.updateDashboardKPIs = async function () {
  try {
    const k = await fetch('http://localhost:8000/api/kpis').then(r => r.json());
    // _applyKPIs is defined in api-client.js
    if (typeof _applyKPIs === 'function') {
      _applyKPIs(k);
    }
  } catch {
    // Backend offline — compute locally from window globals
    _updateKPIsLocally();
  }
};

/* ──────────────────────────────────── RECENT ORDERS ─────────────── */
window._buildRecentOrders = function () {
  const list = document.getElementById('recent-orders-list');
  if (!list) return;
  const recent = (window.ordersData || []).slice(0, 6);

  if (!recent.length) {
    list.innerHTML = '<div class="empty-state" style="padding:24px"><p>No orders yet</p></div>';
    return;
  }

  list.innerHTML = recent.map(po => {
    const vendor = getVendor(po.vendorId);
    return `
      <div class="recent-order-item" onclick="switchTab('orders');openPODetail('${po.id}')">
        <div class="recent-order-info">
          <div class="recent-order-id">${po.id} ${po.agentGenerated ? '🤖' : ''}</div>
          <div class="recent-order-meta">${vendor.name} · <span class="badge ${statusClass(po.status)}" style="padding:1px 6px;font-size:10px">${po.status}</span></div>
        </div>
        <div class="recent-order-amount">${fmtINR(po.totalAmount)}</div>
      </div>
    `;
  }).join('');
};

/* ──────────────────────────────────── OFFLINE KPI FALLBACK ─────── */
function _updateKPIsLocally() {
  const criticals = (window.inventoryData || []).filter(i => getStockStatus(i) === 'critical');
  const lows      = (window.inventoryData || []).filter(i => getStockStatus(i) === 'low');
  const risks     = criticals.length + lows.length;
  const now       = new Date();
  const autoPos   = (window.ordersData || []).filter(o => {
    const d = new Date(o.createdAt);
    return o.agentGenerated && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;
  const pending = (window.ordersData || []).filter(o => o.status === 'Pending Approval').length;
  const savings = Math.round(autoPos * 14200 + (lows.length === 0 ? 85000 : 0));

  _setText('kpi-savings-val',  fmtINR(savings));
  _setText('kpi-orders-val',   autoPos);
  _setText('kpi-stockout-val', risks);
  _setText('pending-badge',    pending);
  _setText('alert-badge',      risks);
}

function _setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

/* ──────────────────────────────────── LOADER / OFFLINE UI ─────── */
function _showLoader(visible) {
  // Simple opacity fade on app shell
  const app = document.getElementById('app');
  if (app) app.style.opacity = visible ? '0.6' : '1';
}

function _showOfflineBanner() {
  const banner = document.createElement('div');
  banner.id = 'offline-banner';
  banner.style.cssText = `
    position:fixed;top:0;left:0;right:0;z-index:9999;
    background:linear-gradient(90deg,var(--amber),#d97706);
    color:#000;text-align:center;padding:8px;font-size:13px;font-weight:700;
  `;
  banner.textContent = '⚠️  Python backend offline — start with: uvicorn backend.main:app --reload   (data is local only)';
  document.body.prepend(banner);
}

/* ──────────────────────────────────── SCAN OVERRIDE ───────────── */
// The agent-scan interval is now driven by APScheduler on the backend.
// The frontend scan-interval selector sends an update to the backend config.
document.addEventListener('DOMContentLoaded', () => {
  const scanEl = document.getElementById('scan-interval');
  if (scanEl) {
    scanEl.addEventListener('change', async () => {
      const secs = Math.floor(parseInt(scanEl.value) / 1000);
      try {
        await fetch('http://localhost:8000/api/agent/config', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ scan_interval_secs: secs }),
        });
        showToast(`Scan interval updated to ${secs}s`, 'info', 2000);
      } catch {
        showToast('Config update failed — backend offline?', 'warning');
      }
    });
  }
});

console.log('[MedCore] App bootstrap module loaded');
