/**
 * api-client.js
 * Communicates with the FastAPI backend.
 * Populates the same global `window.*Data` variables the render
 * functions already depend on, so all other JS files need zero changes.
 */

const API_BASE = 'http://localhost:8000';
const WS_URL   = 'ws://localhost:8000/ws/events';

/* ──────────────────────────────────── LOW-LEVEL FETCH ─────────── */
async function _get(path) {
  const r = await fetch(API_BASE + path);
  if (!r.ok) throw new Error(`GET ${path} → ${r.status}`);
  return r.json();
}

async function _post(path, body = {}) {
  const r = await fetch(API_BASE + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error(err.detail || `POST ${path} → ${r.status}`);
  }
  return r.json();
}

async function _patch(path, body = {}) {
  const r = await fetch(API_BASE + path, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error(err.detail || `PATCH ${path} → ${r.status}`);
  }
  return r.json();
}

/* ──────────────────────────────────── DATA SYNC ────────────────── */

/** Pull all data from the backend and populate window globals */
window.syncAllData = async function () {
  const [inventory, vendors, orders, txns, kpis, agent, chain] = await Promise.all([
    _get('/api/inventory'),
    _get('/api/vendors'),
    _get('/api/orders'),
    _get('/api/blockchain/transactions'),
    _get('/api/kpis'),
    _get('/api/agent/status'),
    _get('/api/blockchain/stats'),
  ]);

  // Re-hydrate globals (keep the same shape the render functions expect)
  window.inventoryData = inventory.map(_normaliseItem);
  window.vendorData    = vendors.map(_normaliseVendor);
  window.ordersData    = orders.map(_normaliseOrder);
  window.txData        = txns.map(_normaliseTx);

  _applyKPIs(kpis);
  _applyAgentStatus(agent);
  _applyChainStats(chain);

  return { inventory, vendors, orders };
};

window.syncInventory = async function () {
  const data = await _get('/api/inventory');
  window.inventoryData = data.map(_normaliseItem);
  renderInventoryTable();
};

window.syncOrders = async function () {
  const data = await _get('/api/orders');
  window.ordersData = data.map(_normaliseOrder);
  renderOrders();
  _buildRecentOrders();
};

window.syncBlockchain = async function () {
  const [txns, chain] = await Promise.all([
    _get('/api/blockchain/transactions'),
    _get('/api/blockchain/stats'),
  ]);
  window.txData = txns.map(_normaliseTx);
  _applyChainStats(chain);
  renderBlockchainTab();
};

/* ──────────────────────────────────── API ACTIONS ──────────────── */

/** Adjust stock for an item and re-render inventory */
window.apiAdjustStock = async function (itemId, newQty, reason) {
  await _patch(`/api/inventory/${itemId}`, { new_qty: newQty, reason });
  await window.syncInventory();
  updateDashboardKPIs();
};

/** Create a purchase order via backend */
window.apiCreateOrder = async function (vendorId, itemId, qty, unitPrice, priority, notes) {
  const po = await _post('/api/orders', {
    vendor_id: vendorId, item_id: itemId,
    qty, unit_price: unitPrice, priority, notes,
  });
  await window.syncOrders();
  updateDashboardKPIs();
  return po;
};

/** Approve a pending PO */
window.apiApprovePO = async function (poId) {
  const po = await _patch(`/api/orders/${poId}/approve`);
  await window.syncOrders();
  updateDashboardKPIs();
  return po;
};

/** Anchor a PO to Algorand via backend */
window.apiAnchorPO = async function (poId) {
  showToast('Broadcasting transaction to Algorand Testnet...', 'info');
  try {
    const result = await _post(`/api/blockchain/anchor/${poId}`);
    showToast(`✅ PO ${poId} anchored — Block #${result.block_num}`, 'success');
    await window.syncOrders();
    await window.syncBlockchain();
    updateDashboardKPIs();
    return result;
  } catch (e) {
    showToast('Anchor failed: ' + e.message, 'error');
    throw e;
  }
};

/** Trigger an agent scan */
window.apiTriggerScan = async function () {
  await _post('/api/agent/scan');
};

/** Update agent config */
window.apiUpdateAgentConfig = async function (config) {
  return _patch('/api/agent/config', config);
};

/* ──────────────────────────────────── WEBSOCKET ────────────────── */
let _ws = null;
let _wsRetries = 0;

window.initWebSocket = function () {
  if (_ws && _ws.readyState === WebSocket.OPEN) return;

  _ws = new WebSocket(WS_URL);

  _ws.onopen = () => {
    _wsRetries = 0;
    console.log('[MedCore] WebSocket connected');
    addConsoleLog('🔌 Real-time link established with Python backend', 'system');
  };

  _ws.onmessage = async (ev) => {
    let msg;
    try { msg = JSON.parse(ev.data); } catch { return; }
    await _handleWsEvent(msg);
  };

  _ws.onclose = () => {
    console.warn('[MedCore] WebSocket closed — retrying in', Math.min(30, ++_wsRetries * 2), 's');
    setTimeout(window.initWebSocket, Math.min(30_000, _wsRetries * 2_000));
  };

  _ws.onerror = (e) => console.error('[MedCore] WS error', e);
};

async function _handleWsEvent(msg) {
  const { type, payload } = msg;

  switch (type) {
    case 'log':
      addConsoleLog(payload.msg, payload.type || 'info');
      break;

    case 'data_refresh':
      if (payload.inventory) { await window.syncInventory(); updateDashboardKPIs(); }
      if (payload.orders)    { await window.syncOrders();    _buildRecentOrders(); }
      if (payload.blockchain){ await window.syncBlockchain(); }
      if (payload.kpis)      { const k = await _get('/api/kpis'); _applyKPIs(k); }
      break;

    case 'agent_state':
      _applyAgentRunning(payload.running);
      break;

    case 'scan_complete':
      addNotification(
        '🔍',
        payload.pos_created > 0
          ? `Agent scan complete — <strong>${payload.pos_created} PO(s)</strong> created`
          : 'Agent scan complete — all items normal',
        payload.pos_created > 0 ? 'warning' : 'success',
      );
      break;
  }
}

/* ──────────────────────────────────── NORMALISE HELPERS ────────── */
// Convert snake_case API responses → camelCase shape that render fns expect

function _normaliseItem(d) {
  return {
    id:           d.id,
    name:         d.name,
    sku:          d.sku,
    category:     d.category,
    unit:         d.unit,
    currentStock: d.current_stock,
    reorderPoint: d.reorder_point,
    maxStock:     d.max_stock,
    unitPrice:    d.unit_price,
    vendorId:     d.vendor_id,
    leadDays:     d.lead_days,
    // pre-computed from backend
    _status:      d.status,
    totalValue:   d.total_value,
    stockPct:     d.stock_pct,
  };
}

function _normaliseVendor(d) {
  return {
    id:              d.id,
    name:            d.name,
    location:        d.location,
    categories:      d.categories,
    rating:          d.rating,
    leadTime:        d.lead_time,
    priceScore:      d.price_score,
    deliveryRate:    d.delivery_rate,
    certifications:  d.certifications,
    contactPerson:   d.contact_person,
    phone:           d.phone,
    email:           d.email,
    totalOrders:     d.total_orders,
    onTimeDelivery:  d.on_time_delivery,
    compositeScore:  d.composite_score,
  };
}

function _normaliseOrder(d) {
  return {
    id:             d.id,
    createdAt:      new Date(d.created_at),
    vendorId:       d.vendor_id,
    status:         d.status,
    items:          (d.items || []).map(li => ({
      itemId:    li.item_id,
      name:      li.name,
      qty:       li.qty,
      unit:      li.unit,
      unitPrice: li.unit_price,
    })),
    totalAmount:    d.total_amount,
    agentGenerated: d.agent_generated,
    priority:       d.priority,
    notes:          d.notes,
    txHash:         d.tx_hash,
    blockNum:       d.block_num,
    deliveryDate:   d.delivery_date ? new Date(d.delivery_date) : null,
  };
}

function _normaliseTx(d) {
  return {
    id:        d.id,
    poId:      d.po_id,
    vendor:    d.vendor,
    amount:    d.amount,
    status:    d.status,
    block:     d.block,
    timestamp: new Date(d.timestamp),
    hash:      d.hash,
  };
}

/* ──────────────────────────────────── APPLY TO DOM ─────────────── */
function _applyKPIs(k) {
  _setText('kpi-savings-val',  fmtINR(k.savings));
  _setText('kpi-orders-val',   k.auto_pos);
  _setText('kpi-stockout-val', k.stockout_risks);
  _setText('kpi-chain-val',    k.on_chain);
  _setText('alert-badge',      k.stockout_risks || 0);
  _setText('pending-badge',    k.pending_approvals || 0);

  const trendEl = document.getElementById('kpi-orders-trend');
  if (trendEl) trendEl.textContent = `↑ ${k.pending_approvals} pending approval`;

  const stockTrend = document.getElementById('kpi-stock-trend');
  if (stockTrend) {
    stockTrend.textContent  = `${k.critical_count} critical, ${k.low_count} low`;
    stockTrend.className    = `kpi-trend ${k.critical_count > 0 ? 'down' : ''}`;
  }
}

function _applyAgentStatus(a) {
  _applyAgentRunning(a.running);
  _setText('stat-scans',     a.scan_count);
  _setText('stat-pos',       a.po_created);
  _setText('stat-alerts',    a.alert_count);
  _setText('stat-amount',    fmtINR(a.total_amount));
  _setText('stat-last-scan', a.last_scan || 'Never');
  _setText('stat-items',     a.items_monitored);
}

function _applyAgentRunning(running) {
  const dot    = document.getElementById('agent-dot');
  const txt    = document.getElementById('agent-status-text');
  const pulse  = document.getElementById('agent-pulse');
  const pLarge = document.getElementById('agent-pulse-large');
  const label  = document.getElementById('agent-running-label');
  const btn    = document.getElementById('agent-toggle-btn');

  if (dot)    dot.className = 'status-dot ' + (running ? 'running' : 'paused');
  if (txt)    txt.textContent = running ? 'Running' : 'Paused';
  if (pulse)  pulse.style.display = running ? 'block' : 'none';
  if (pLarge) pLarge.style.background = running ? 'var(--emerald)' : 'var(--amber)';
  if (label)  { label.textContent = running ? 'AGENT RUNNING' : 'AGENT PAUSED'; label.style.color = running ? 'var(--emerald)' : 'var(--amber)'; }
  if (btn)    btn.textContent = running ? 'Pause Agent' : 'Resume Agent';
}

function _applyChainStats(c) {
  _setText('chain-anchored',  c.anchored);
  _setText('chain-confirmed', c.confirmed);
  _setText('chain-pending',   c.pending);
  _setText('chain-value',     fmtINR(c.total_value));
  _setText('kpi-chain-val',   c.confirmed);
  _setText('wallet-short',    c.wallet ? c.wallet.slice(0, 6) + '...' + c.wallet.slice(-4) : 'Not Connected');
  _setText('wallet-address-display', c.wallet || 'Not connected — Demo mode active');
  _setText('algo-balance',    c.balance ? c.balance + ' ALGO' : '—');
}

function _setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

/* ──────────────────────────────────── OVERRIDE GLOBALS ─────────── */
// Patch the global functions that the existing JS modules call,
// so writes go through the backend instead of mutating locals only.

// Override getStockStatus to use the API-provided status if available
const _origGetStockStatus = window.getStockStatus;
window.getStockStatus = function (item) {
  if (item._status) return item._status;
  return _origGetStockStatus(item);
};

// Patch anchorPO (blockchain tab & PO modal)
window.anchorPO = async function (poId) {
  return window.apiAnchorPO(poId);
};

// Patch triggerAgentScan
window.triggerAgentScan = async function () {
  if (!store_agent_running()) {
    showToast('Agent is paused — resume first', 'warning');
    return;
  }
  showToast('Agent scan triggered', 'info', 2000);
  addConsoleLog('🔍 Manual scan requested...', 'system');
  await window.apiTriggerScan();
};

// Patch toggleAgent
window.toggleAgent = async function () {
  const btn = document.getElementById('agent-toggle-btn');
  const isRunning = btn && btn.textContent.includes('Pause');
  await window.apiUpdateAgentConfig({ running: !isRunning });
  showToast(isRunning ? 'Agent paused' : 'Agent resumed', isRunning ? 'warning' : 'success');
};

function store_agent_running() {
  const dot = document.getElementById('agent-dot');
  return dot && dot.classList.contains('running');
}

// Patch applyStockAdjust to call backend
window.applyStockAdjust = async function () {
  const itemId = document.getElementById('adjust-item-select')?.value;
  const qty    = parseFloat(document.getElementById('adjust-qty')?.value);
  const reason = document.getElementById('adjust-reason')?.value || 'Manual Adjustment';
  if (!itemId || isNaN(qty) || qty < 0) { showToast('Please enter a valid quantity', 'warning'); return; }
  closeModal('stock-modal');
  showToast('Updating stock via backend...', 'info', 1500);
  await window.apiAdjustStock(itemId, qty, reason);
  showToast('Stock updated successfully', 'success');
};

// Patch _submitManualPO used inside inventory.js
window._patchedSubmitPO = async function (item) {
  const qty   = parseInt(document.getElementById('manual-po-qty')?.value || 0);
  const price = parseFloat(document.getElementById('manual-po-price')?.value || 0);
  const notes = document.getElementById('manual-po-notes')?.value || '';
  if (!qty || !price) { showToast('Please fill in quantity and price', 'warning'); return; }
  closeModal('po-modal');
  showToast('Creating PO...', 'info', 1500);
  const po = await window.apiCreateOrder(item.vendorId, item.id, qty, price, 'Medium', notes);
  showToast(`✅ PO ${po.id} created`, 'success');
  addNotification('📄', `New PO: <strong>${po.id}</strong>`, 'info');
};

// Patch createManualPO to use backend submit
const _origCreateManualPO = window.createManualPO;
window.createManualPO = function (itemId) {
  _origCreateManualPO(itemId);
  // Replace the submit onclick
  setTimeout(() => {
    const btn = document.getElementById('po-anchor-btn');
    if (btn && btn.textContent.includes('Submit')) {
      const item = window.inventoryData.find(i => i.id === itemId);
      if (item) btn.onclick = () => window._patchedSubmitPO(item);
    }
  }, 50);
};

// Patch _approvePO in orders.js
window._approvePO_backend = async function (poId) {
  await window.apiApprovePO(poId);
  closeModal('po-modal');
  showToast(`✅ PO ${poId} approved`, 'success');
  addNotification('✅', `PO <strong>${poId}</strong> approved`, 'success');
};

console.log('[MedCore] API client loaded — backend:', API_BASE);
