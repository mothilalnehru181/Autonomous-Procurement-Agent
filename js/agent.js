/**
 * agent.js — Autonomous procurement agent engine
 * EOQ reorder logic, agent loop, console logging
 */

window.AgentEngine = (function () {
  let _running    = true;
  let _scanCount  = 0;
  let _poCreated  = 0;
  let _alertCount = 0;
  let _totalAmt   = 0;
  let _timer      = null;

  /* ──────────────────────────────────────── PUBLIC ─────────────── */

  function init() {
    _updateAgentUI(true);
    _scheduleNext();
    addConsoleLog('🟢 Procurement agent initialized — monitoring ' + window.inventoryData.length + ' items', 'system');
  }

  function toggle() {
    _running = !_running;
    _updateAgentUI(_running);

    if (_running) {
      addConsoleLog('▶️  Agent resumed', 'success');
      addNotification('▶️', 'Procurement agent <strong>resumed</strong>', 'success');
      _scheduleNext();
    } else {
      clearTimeout(_timer);
      addConsoleLog('⏸️  Agent paused by user', 'warning');
      addNotification('⏸️', 'Procurement agent <strong>paused</strong>', 'warning');
    }
    showToast(_running ? 'Agent resumed' : 'Agent paused', _running ? 'success' : 'warning');
  }

  async function runScan() {
    if (!_running) { showToast('Agent is paused — resume first', 'warning'); return; }
    addConsoleLog('🔍 Starting inventory scan...', 'system');
    await _sleep(600);
    await _doScan();
  }

  function isRunning() { return _running; }

  /* ──────────────────────────────────────── CORE SCAN ─────────── */

  async function _doScan() {
    _scanCount++;
    const now = new Date();
    _setText('stat-scans',     _scanCount);
    _setText('stat-last-scan', now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));

    const autoThreshold = parseInt(document.getElementById('auto-approve-threshold')?.value || 50000);
    const algo          = document.getElementById('vendor-selection-algo')?.value || 'score';
    const safetyFactor  = parseFloat(document.getElementById('safety-factor')?.value || 1.2);

    const criticals = [];
    const lows      = [];

    window.inventoryData.forEach(item => {
      const status = getStockStatus(item);
      if (status === 'critical') criticals.push(item);
      else if (status === 'low') lows.push(item);
    });

    _alertCount += criticals.length + lows.length;
    _setText('stat-alerts', _alertCount);
    _setText('alert-badge', criticals.length + lows.length);

    if (criticals.length === 0 && lows.length === 0) {
      addConsoleLog('✅ Scan complete — all ' + window.inventoryData.length + ' items within normal range', 'success');
      _addActivity('✅', 'Routine scan complete — no reorders needed', 'success');
      _scheduleNext();
      return;
    }

    // Log findings
    if (criticals.length) {
      addConsoleLog(`🔴 CRITICAL: ${criticals.length} item(s) below 30% threshold — immediate reorder triggered`, 'danger');
      criticals.forEach(item => addConsoleLog(`   → ${item.name}: ${item.currentStock} ${item.unit} (threshold: ${item.reorderPoint})`, 'danger'));
    }
    if (lows.length) {
      addConsoleLog(`🟡 LOW STOCK: ${lows.length} item(s) at reorder point`, 'warning');
    }

    // Process criticals first (bypass approval)
    for (const item of criticals) {
      await _sleep(500 + Math.random() * 400);
      const vendor = _selectVendor(item, algo);
      if (!vendor) continue;

      const eoqQty = _calcEOQ(item, safetyFactor);
      const total  = eoqQty * item.unitPrice;
      const status = 'Blockchain Confirmed'; // bypass for critical

      const po = _createPO(item, vendor, eoqQty, total, 'Critical', true, status,
        `Auto-generated: CRITICAL stock — immediate reorder, express shipping. EOQ: ${eoqQty} ${item.unit}`);

      if (total <= autoThreshold) {
        addConsoleLog(`⚡ Auto-approved PO ${po.id} (₹${total.toLocaleString()} < threshold ₹${autoThreshold.toLocaleString()})`, 'success');
      }

      if (status === 'Blockchain Confirmed') {
        await _anchorImmediately(po);
      }

      addNotification('🔴', `Critical reorder: <strong>${item.name}</strong> — PO ${po.id} created`, 'danger');
    }

    // Process lows (normal approval)
    for (const item of lows) {
      await _sleep(300 + Math.random() * 300);
      const vendor = _selectVendor(item, algo);
      if (!vendor) continue;

      const eoqQty = _calcEOQ(item, safetyFactor);
      const total  = eoqQty * item.unitPrice;
      const autoApprove = total <= autoThreshold;
      const poStatus = autoApprove ? 'Approved' : 'Pending Approval';

      const po = _createPO(item, vendor, eoqQty, total, 'High', true, poStatus,
        `Auto-generated: Stock at reorder point. EOQ: ${eoqQty} ${item.unit}. ${autoApprove ? 'Auto-approved (below threshold).' : 'Manual approval required.'}`);

      if (!autoApprove) {
        addConsoleLog(`⚠️  PO ${po.id} requires approval (₹${total.toLocaleString()} > threshold)`, 'warning');
        addNotification('⚠️', `PO <strong>${po.id}</strong> pending approval — ${fmtINR(total)}`, 'warning');
      } else {
        addConsoleLog(`✅ PO ${po.id} auto-approved — ${fmtINR(total)}`, 'success');
      }
    }

    addConsoleLog(`📊 Scan #${_scanCount} complete — ${criticals.length + lows.length} PO(s) created`, 'system');
    renderOrders();
    renderInventoryTable();
    updateDashboardKPIs();
    _buildRecentOrders();
    _scheduleNext();
  }

  /* ──────────────────────────────────────── VENDOR SELECTION ──── */
  function _selectVendor(item, algo) {
    const candidates = window.vendorData.filter(v => v.categories.includes(item.category));
    if (!candidates.length) return null;

    switch (algo) {
      case 'price':    return candidates.sort((a,b) => b.priceScore - a.priceScore)[0];
      case 'rating':   return candidates.sort((a,b) => b.rating - a.rating)[0];
      case 'leadtime': return candidates.sort((a,b) => a.leadTime - b.leadTime)[0];
      default: {      // score: composite
        return candidates.sort((a,b) => {
          const sa = a.priceScore * 0.5 + a.rating * 10 * 0.3 + (1 - a.leadTime / 21) * 100 * 0.2;
          const sb = b.priceScore * 0.5 + b.rating * 10 * 0.3 + (1 - b.leadTime / 21) * 100 * 0.2;
          return sb - sa;
        })[0];
      }
    }
  }

  /* ──────────────────────────────────────── EOQ CALCULATION ────── */
  function _calcEOQ(item, safetyFactor) {
    // EOQ = sqrt(2 * D * S / H) - simplified with safety factor
    const demand       = item.reorderPoint * 12;
    const orderingCost = 5000; // ₹5000 fixed order cost
    const holdingCost  = item.unitPrice * 0.2; // 20% holding cost
    const rawEOQ       = Math.sqrt((2 * demand * orderingCost) / holdingCost);
    const safetyStock  = item.reorderPoint * (safetyFactor - 1);
    const qty          = Math.ceil(rawEOQ + safetyStock);
    return Math.min(qty, item.maxStock - item.currentStock);
  }

  /* ──────────────────────────────────────── CREATE PO ──────────── */
  function _createPO(item, vendor, qty, total, priority, agentGen, status, notes) {
    const po = {
      id:             genPoId(),
      createdAt:      new Date(),
      vendorId:       vendor.id,
      status,
      items:          [{ itemId: item.id, name: item.name, qty, unit: item.unit, unitPrice: item.unitPrice }],
      totalAmount:    total,
      agentGenerated: agentGen,
      priority,
      notes,
      txHash:         null,
      blockNum:       null,
      deliveryDate:   new Date(Date.now() + vendor.leadTime * 86400000),
    };
    window.ordersData.unshift(po);
    _poCreated++;
    _totalAmt += total;
    _setText('stat-pos',    _poCreated);
    _setText('stat-amount', fmtINR(_totalAmt));

    addConsoleLog(`📦 PO created: ${po.id} — ${item.name} × ${qty} ${item.unit} via ${vendor.name} (${fmtINR(total)})`, 'info');
    _addActivity('📋', `PO <strong>${po.id}</strong> created — ${item.name} × ${qty} (${fmtINR(total)})`, 'info');
    return po;
  }

  /* ──────────────────────────────────────── AUTO ANCHOR ──────── */
  async function _anchorImmediately(po) {
    await _sleep(800);
    const txHash = genTxId();
    const block  = 47892341 + Math.floor(Math.random() * 200);
    po.txHash   = txHash;
    po.blockNum  = block;
    po.status    = 'Blockchain Confirmed';
    window.txData.unshift({
      id:        txHash.slice(0, 10),
      poId:      po.id,
      vendor:    getVendor(po.vendorId).name,
      amount:    po.totalAmount,
      status:    'confirmed',
      block,
      timestamp: new Date(),
      hash:      txHash,
    });
    addConsoleLog(`⛓️  PO ${po.id} auto-anchored → TX ${txHash.slice(0,12)}... Block #${block}`, 'success');
    renderBlockchainTab();
  }

  /* ──────────────────────────────────────── HELPERS ────────────── */
  function _scheduleNext() {
    clearTimeout(_timer);
    const interval = parseInt(document.getElementById('scan-interval')?.value || 30000);
    _timer = setTimeout(() => { if (_running) _doScan(); }, interval);
  }

  function _updateAgentUI(running) {
    const dot   = document.getElementById('agent-dot');
    const txt   = document.getElementById('agent-status-text');
    const pulse = document.getElementById('agent-pulse');
    const pLarge= document.getElementById('agent-pulse-large');
    const label = document.getElementById('agent-running-label');
    const btn   = document.getElementById('agent-toggle-btn');

    if (dot)   { dot.className = 'status-dot ' + (running ? 'running' : 'paused'); }
    if (txt)   txt.textContent = running ? 'Running' : 'Paused';
    if (pulse) pulse.style.display = running ? 'block' : 'none';
    if (pLarge)pLarge.style.background = running ? 'var(--emerald)' : 'var(--amber)';
    if (label) { label.textContent = running ? 'AGENT RUNNING' : 'AGENT PAUSED'; label.style.color = running ? 'var(--emerald)' : 'var(--amber)'; }
    if (btn)   btn.textContent = running ? 'Pause Agent' : 'Resume Agent';
  }

  function _addActivity(icon, msg, type) {
    const list = document.getElementById('activity-feed-list');
    if (!list) return;
    const now  = new Date();
    const item = document.createElement('div');
    item.className = 'activity-item';
    item.innerHTML = `
      <div class="activity-dot ${type}"></div>
      <div class="activity-text">${msg}</div>
      <span class="activity-time">${now.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</span>
    `;
    list.prepend(item);
    // Keep max 20 items
    while (list.children.length > 20) list.removeChild(list.lastChild);
  }

  function _setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function _sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  return { init, toggle, runScan, isRunning };
})();

/* ── Global bindings ── */
window.toggleAgent    = () => AgentEngine.toggle();
window.triggerAgentScan = () => AgentEngine.runScan();

console.log('[MedCore] Agent module loaded');
