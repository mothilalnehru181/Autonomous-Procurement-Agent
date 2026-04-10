/**
 * vendors.js — Vendor grid rendering and detail modal
 */

/* ──────────────────────────────────────── RENDER VENDORS ─────── */
window.renderVendors = function() {
  const grid   = document.getElementById('vendor-grid');
  const q      = (document.getElementById('vendor-search')?.value || '').toLowerCase();
  let vendors  = window.vendorData;
  if (q) vendors = vendors.filter(v => v.name.toLowerCase().includes(q) || v.location.toLowerCase().includes(q) || v.categories.some(c => c.toLowerCase().includes(q)));

  if (!vendors.length) {
    grid.innerHTML = '<div class="empty-state"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg><p>No vendors match your search</p></div>';
    return;
  }

  grid.innerHTML = vendors.map(v => {
    const initials = v.name.split(' ').slice(0, 2).map(w => w[0]).join('');
    const stars = _renderStars(v.rating);
    const score = _scoreColor(v.priceScore);
    return `
      <div class="vendor-card" onclick="openVendorDetail('${v.id}')">
        <div class="vendor-card-header">
          <div class="vendor-avatar">${initials}</div>
          <div class="vendor-info">
            <div class="vendor-name">${v.name}</div>
            <div class="vendor-location">📍 ${v.location}</div>
          </div>
          <div class="vendor-score-badge" style="color:${score.color};background:${score.bg};border-color:${score.border}">${v.priceScore}</div>
        </div>

        <div class="vendor-tags">
          ${v.categories.map(c => `<span class="vendor-tag">${c}</span>`).join('')}
          ${v.certifications.slice(0, 3).map(c => `<span class="vendor-tag" style="color:var(--emerald);border-color:rgba(16,185,129,0.2)">${c}</span>`).join('')}
        </div>

        <div class="vendor-metrics">
          <div class="vendor-metric">
            <span class="vendor-metric-val">${stars}</span>
            <span class="vendor-metric-label">Rating</span>
          </div>
          <div class="vendor-metric">
            <span class="vendor-metric-val" style="color:var(--cyan)">${v.leadTime}d</span>
            <span class="vendor-metric-label">Lead Time</span>
          </div>
          <div class="vendor-metric">
            <span class="vendor-metric-val" style="color:var(--emerald)">${v.onTimeDelivery}%</span>
            <span class="vendor-metric-label">On-Time</span>
          </div>
        </div>
      </div>
    `;
  }).join('');
};

/* ──────────────────────────────────────── VENDOR DETAIL MODAL ── */
window.openVendorDetail = function(vendorId) {
  const v = window.vendorData.find(x => x.id === vendorId);
  if (!v) return;

  const orders = window.ordersData.filter(o => o.vendorId === vendorId);
  const certs  = v.certifications.map(c => `<span class="badge confirmed" style="margin-right:4px">${c}</span>`).join('');

  document.getElementById('po-modal-title').textContent = v.name;
  document.getElementById('po-modal-body').innerHTML = `
    <div class="po-detail-grid">
      <div class="po-detail-field"><div class="po-detail-label">Location</div><div class="po-detail-val">📍 ${v.location}</div></div>
      <div class="po-detail-field"><div class="po-detail-label">Contact</div><div class="po-detail-val">${v.contactPerson}</div></div>
      <div class="po-detail-field"><div class="po-detail-label">Phone</div><div class="po-detail-val">${v.phone}</div></div>
      <div class="po-detail-field"><div class="po-detail-label">Email</div><div class="po-detail-val">${v.email}</div></div>
      <div class="po-detail-field"><div class="po-detail-label">Rating</div><div class="po-detail-val">${v.rating} ⭐ (${v.totalOrders} orders)</div></div>
      <div class="po-detail-field"><div class="po-detail-label">Lead Time</div><div class="po-detail-val">${v.leadTime} days</div></div>
      <div class="po-detail-field"><div class="po-detail-label">Price Score</div><div class="po-detail-val">${v.priceScore}/100</div></div>
      <div class="po-detail-field"><div class="po-detail-label">On-Time Delivery</div><div class="po-detail-val" style="color:var(--emerald)">${v.onTimeDelivery}%</div></div>
    </div>
    <div class="po-detail-section">
      <strong style="font-size:12px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px">Certifications</strong>
      <div style="margin-top:8px">${certs}</div>
    </div>
    <div class="po-detail-section">
      <strong style="font-size:12px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px">Recent Orders</strong>
      ${orders.length ? `
        <table class="po-items-table" style="margin-top:8px">
          <thead><tr><th>PO ID</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
          <tbody>${orders.slice(0, 5).map(o => `
            <tr>
              <td style="font-family:monospace;color:var(--cyan)">${o.id}</td>
              <td>${fmtINR(o.totalAmount)}</td>
              <td><span class="badge ${statusClass(o.status)}">${o.status}</span></td>
              <td>${fmtDate(o.createdAt)}</td>
            </tr>
          `).join('')}</tbody>
        </table>
      ` : '<p style="color:var(--text-muted);font-size:13px;margin-top:8px">No orders yet with this vendor.</p>'}
    </div>
  `;
  document.getElementById('po-approve-btn').style.display = 'none';
  document.getElementById('po-anchor-btn').textContent = '📞 Place Quick Order';
  document.getElementById('po-anchor-btn').onclick = () => { closeModal('po-modal'); showToast('Redirecting to order creation...', 'info'); switchTab('orders'); };
  openModal('po-modal');
};

/* ──────────────────────────────────────── HELPERS ─────────────── */
function _renderStars(rating) {
  const full  = Math.floor(rating);
  const half  = rating % 1 >= 0.5;
  return '★'.repeat(full) + (half ? '☆' : '') + '☆'.repeat(5 - full - (half ? 1 : 0));
}

function _scoreColor(score) {
  if (score >= 90) return { color: 'var(--emerald)', bg: 'var(--emerald-dim)', border: 'var(--emerald)' };
  if (score >= 80) return { color: 'var(--cyan)',    bg: 'var(--cyan-dim)',    border: 'var(--cyan)' };
  return              { color: 'var(--amber)',    bg: 'var(--amber-dim)',    border: 'var(--amber)' };
}

console.log('[MedCore] Vendors module loaded');
