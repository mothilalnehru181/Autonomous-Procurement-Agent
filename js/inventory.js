/**
 * inventory.js — Inventory table rendering, filtering, and stock adjustment
 */

/* ──────────────────────────────────────── RENDER TABLE ─────────── */
window.renderInventoryTable = function() {
  const tbody    = document.getElementById('inventory-body');
  const catFilter  = (document.getElementById('inv-category-filter')?.value || '').toLowerCase();
  const statFilter = (document.getElementById('inv-status-filter')?.value || '').toLowerCase();

  let items = window.inventoryData;
  if (catFilter)  items = items.filter(i => i.category.toLowerCase() === catFilter);
  if (statFilter) items = items.filter(i => getStockStatus(i) === statFilter);

  if (!items.length) {
    tbody.innerHTML = `<tr><td colspan="10"><div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 8h14M5 12h14M5 16h14"/><rect x="3" y="4" width="18" height="16" rx="2"/></svg><p>No items match the current filters</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = items.map(item => {
    const status  = getStockStatus(item);
    const pct     = Math.min(100, (item.currentStock / item.maxStock) * 100).toFixed(0);
    const vendor  = getVendor(item.vendorId);
    const value   = fmtINR(item.currentStock * item.unitPrice);

    return `
      <tr onclick="openItemDetail('${item.id}')">
        <td>
          <div style="font-weight:600;color:var(--text-primary)">${item.name}</div>
          <div style="font-size:11px;color:var(--text-muted)">${fmtINR(item.currentStock * item.unitPrice)} total value</div>
        </td>
        <td><span class="badge ${item.category === 'Chemicals' ? 'approved' : item.category === 'Packaging' ? 'delivered' : 'confirmed'}">${item.category}</span></td>
        <td style="font-family:'JetBrains Mono',monospace;font-size:11px;color:var(--text-muted)">${item.sku}</td>
        <td>
          <div class="stock-bar-wrap">
            <div class="stock-bar-bg"><div class="stock-bar-fill ${status}" style="width:${pct}%"></div></div>
            <span class="stock-val">${item.currentStock.toLocaleString('en-IN')}</span>
          </div>
        </td>
        <td style="color:var(--text-muted)">${item.reorderPoint.toLocaleString('en-IN')}</td>
        <td style="color:var(--text-muted)">${item.unit}</td>
        <td style="font-weight:600">${fmtINR(item.unitPrice)}</td>
        <td><span class="badge ${status}">${status.charAt(0).toUpperCase() + status.slice(1)}</span></td>
        <td style="font-size:12px">${vendor.name}</td>
        <td>
          <div style="display:flex;gap:6px">
            <button class="action-btn" onclick="event.stopPropagation();openAdjustStockModal('${item.id}')">Adjust</button>
            <button class="action-btn" onclick="event.stopPropagation();createManualPO('${item.id}')">PO</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  updateInventoryStats(items.length === window.inventoryData.length ? window.inventoryData : items);
};

/* ──────────────────────────────────────── STATS BAR ─────────── */
function updateInventoryStats(items) {
  const source = items || window.inventoryData;
  const counts = { critical: 0, low: 0, normal: 0, overstock: 0 };
  let totalVal  = 0;

  source.forEach(item => {
    counts[getStockStatus(item)]++;
    totalVal += item.currentStock * item.unitPrice;
  });

  const setText = (id, val) => { const el = document.getElementById(id); if(el) el.textContent = val; };
  setText('inv-critical-count', counts.critical);
  setText('inv-low-count',      counts.low);
  setText('inv-normal-count',   counts.normal);
  setText('inv-overstock-count',counts.overstock);
  setText('inv-total-value',    fmtINR(totalVal));
}

/* ──────────────────────────────────────── ITEM DETAIL ─────────── */
window.openItemDetail = function(itemId) {
  const item   = window.inventoryData.find(i => i.id === itemId);
  if (!item) return;
  const status  = getStockStatus(item);
  const vendor  = getVendor(item.vendorId);

  document.getElementById('po-modal-title').textContent = item.name;
  document.getElementById('po-modal-body').innerHTML = `
    <div class="po-detail-grid">
      <div class="po-detail-field"><div class="po-detail-label">SKU</div><div class="po-detail-val" style="font-family:monospace">${item.sku}</div></div>
      <div class="po-detail-field"><div class="po-detail-label">Category</div><div class="po-detail-val">${item.category}</div></div>
      <div class="po-detail-field"><div class="po-detail-label">Current Stock</div><div class="po-detail-val">${item.currentStock.toLocaleString()} ${item.unit}</div></div>
      <div class="po-detail-field"><div class="po-detail-label">Reorder Point</div><div class="po-detail-val">${item.reorderPoint.toLocaleString()} ${item.unit}</div></div>
      <div class="po-detail-field"><div class="po-detail-label">Max Stock</div><div class="po-detail-val">${item.maxStock.toLocaleString()} ${item.unit}</div></div>
      <div class="po-detail-field"><div class="po-detail-label">Unit Price</div><div class="po-detail-val">${fmtINR(item.unitPrice)}</div></div>
      <div class="po-detail-field"><div class="po-detail-label">Total Value</div><div class="po-detail-val" style="color:var(--cyan)">${fmtINR(item.currentStock * item.unitPrice)}</div></div>
      <div class="po-detail-field"><div class="po-detail-label">Status</div><div class="po-detail-val"><span class="badge ${status}">${status}</span></div></div>
      <div class="po-detail-field"><div class="po-detail-label">Primary Vendor</div><div class="po-detail-val">${vendor.name}</div></div>
      <div class="po-detail-field"><div class="po-detail-label">Lead Time</div><div class="po-detail-val">${item.leadDays} days</div></div>
    </div>
    <div class="po-detail-section">
      <strong style="font-size:13px;color:var(--text-primary)">Stock Utilisation</strong>
      <div class="stock-bar-wrap" style="margin-top:10px;gap:12px">
        <div class="stock-bar-bg" style="height:10px">
          <div class="stock-bar-fill ${status}" style="width:${Math.min(100,(item.currentStock/item.maxStock*100)).toFixed(0)}%"></div>
        </div>
        <span>${Math.min(100,(item.currentStock/item.maxStock*100)).toFixed(0)}% of max</span>
      </div>
    </div>
  `;
  document.getElementById('po-approve-btn').style.display = 'none';
  document.getElementById('po-anchor-btn').textContent = '🛒 Create Purchase Order';
  document.getElementById('po-anchor-btn').onclick = () => { closeModal('po-modal'); createManualPO(itemId); };
  openModal('po-modal');
};

/* ──────────────────────────────────────── STOCK ADJUST MODAL ─── */
window.openAdjustStockModal = function(preselectedId) {
  const sel = document.getElementById('adjust-item-select');
  sel.innerHTML = window.inventoryData.map(i => `<option value="${i.id}" ${i.id === preselectedId ? 'selected' : ''}>${i.name} (${i.currentStock} ${i.unit})</option>`).join('');
  openModal('stock-modal');
};

window.applyStockAdjust = function() {
  const itemId = document.getElementById('adjust-item-select').value;
  const qty    = parseInt(document.getElementById('adjust-qty').value);
  const reason = document.getElementById('adjust-reason').value;

  if (isNaN(qty) || qty < 0) { showToast('Please enter a valid quantity', 'warning'); return; }

  const item = window.inventoryData.find(i => i.id === itemId);
  if (!item) return;

  const prev = item.currentStock;
  item.currentStock = qty;

  closeModal('stock-modal');
  showToast(`✅ Stock updated: ${item.name} — ${prev} → ${qty} ${item.unit} (${reason})`, 'success');
  addConsoleLog(`📦 Manual stock adjustment: ${item.name} set to ${qty} ${item.unit} (reason: ${reason})`, 'info');
  addNotification('📦', `Stock adjusted: <strong>${item.name}</strong> → ${qty} ${item.unit}`, 'info');

  // Check if now needs reorder
  const status = getStockStatus(item);
  if (status === 'critical' || status === 'low') {
    addConsoleLog(`⚠️ ${item.name} is now ${status} — queuing agent reorder check`, 'warning');
    addNotification('⚠️', `<strong>${item.name}</strong> is ${status} — agent will auto-reorder`, 'warning');
  }

  renderInventoryTable();
  updateDashboardKPIs();
};

/* ──────────────────────────────────────── CREATE MANUAL PO ─── */
window.createManualPO = function(itemId) {
  const item   = window.inventoryData.find(i => i.id === itemId);
  if (!item) return;
  const vendor  = getVendor(item.vendorId);
  const eoqQty  = Math.ceil((item.maxStock - item.currentStock) * 0.8);

  openModal('po-modal');
  document.getElementById('po-modal-title').textContent = 'Create Purchase Order';
  document.getElementById('po-modal-body').innerHTML = `
    <div class="po-create-grid">
      <div class="form-group">
        <label>Item</label>
        <input type="text" value="${item.name}" readonly style="opacity:0.7">
      </div>
      <div class="form-group">
        <label>Vendor</label>
        <input type="text" value="${vendor.name}" readonly style="opacity:0.7">
      </div>
      <div class="form-group">
        <label>Quantity (${item.unit})</label>
        <input type="number" id="manual-po-qty" value="${eoqQty}" min="1">
      </div>
      <div class="form-group">
        <label>Unit Price (₹)</label>
        <input type="number" id="manual-po-price" value="${item.unitPrice}" min="0" step="0.01">
      </div>
    </div>
    <div class="form-group" style="margin-top:8px">
      <label>Notes</label>
      <textarea id="manual-po-notes" placeholder="Add notes for this purchase order...">Manual PO for ${item.name}</textarea>
    </div>
    <div style="background:var(--bg-elevated);border:1px solid var(--border);border-radius:var(--radius-md);padding:14px;margin-top:12px;font-size:13px">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px">
        <span style="color:var(--text-muted)">Estimated Total</span>
        <strong id="manual-po-total" style="color:var(--cyan)">${fmtINR(eoqQty * item.unitPrice)}</strong>
      </div>
      <div style="display:flex;justify-content:space-between">
        <span style="color:var(--text-muted)">Delivery (est.)</span>
        <strong>${item.leadDays} business days</strong>
      </div>
    </div>
  `;

  // Live total update
  ['manual-po-qty','manual-po-price'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => {
      const q = parseFloat(document.getElementById('manual-po-qty')?.value || 0);
      const p = parseFloat(document.getElementById('manual-po-price')?.value || 0);
      const tot = document.getElementById('manual-po-total');
      if (tot) tot.textContent = fmtINR(q * p);
    });
  });

  document.getElementById('po-approve-btn').style.display = 'none';
  document.getElementById('po-anchor-btn').textContent = '📄 Submit PO';
  document.getElementById('po-anchor-btn').onclick = () => _submitManualPO(item);
};

function _submitManualPO(item) {
  const qty   = parseInt(document.getElementById('manual-po-qty')?.value || 0);
  const price = parseFloat(document.getElementById('manual-po-price')?.value || 0);
  const notes = document.getElementById('manual-po-notes')?.value || '';

  if (!qty || !price) { showToast('Please fill in quantity and price', 'warning'); return; }

  const vendor = getVendor(item.vendorId);
  const po = {
    id:             genPoId(),
    createdAt:      new Date(),
    vendorId:       item.vendorId,
    status:         'Pending Approval',
    items:          [{ itemId: item.id, name: item.name, qty, unit: item.unit, unitPrice: price }],
    totalAmount:    qty * price,
    agentGenerated: false,
    priority:       'Medium',
    notes,
    txHash:         null,
    blockNum:       null,
    deliveryDate:   new Date(Date.now() + item.leadDays * 86400000),
  };

  window.ordersData.unshift(po);
  closeModal('po-modal');
  showToast(`✅ PO ${po.id} created — awaiting approval`, 'success');
  addConsoleLog(`📄 Manual PO created: ${po.id} for ${item.name} (qty ${qty})`, 'info');
  addNotification('📄', `New PO created: <strong>${po.id}</strong> — ${vendor.name}`, 'info');
  renderOrders();
  updateDashboardKPIs();
}

console.log('[MedCore] Inventory module loaded');
