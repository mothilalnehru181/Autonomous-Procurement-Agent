/**
 * charts.js — Chart.js chart rendering for Overview and Analytics tabs
 */

let _spendChart     = null;
let _inventoryDonut = null;
let _trendChart     = null;
let _vendorRadar    = null;
let _categoryBar    = null;
let _leadTimeChart  = null;

const CHART_DEFAULTS = {
  responsive: true,
  maintainAspectRatio: true,
  plugins: { legend: { display: false } },
};

const COLORS = {
  cyan:    'rgba(0,212,255,',
  violet:  'rgba(124,58,237,',
  emerald: 'rgba(16,185,129,',
  amber:   'rgba(245,158,11,',
  rose:    'rgba(244,63,94,',
  indigo:  'rgba(99,102,241,',
};

function solid(key, a = 1) { return COLORS[key] + a + ')'; }

/* ──────────────────────────────────────── OVERVIEW CHARTS ─────── */
window.renderOverviewCharts = function() {
  _renderSpendChart();
  _renderInventoryDonut();
};

function _renderSpendChart() {
  const ctx = document.getElementById('spendChart');
  if (!ctx) return;
  if (_spendChart) _spendChart.destroy();

  const months = ['Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr'];
  const chem   = [380000, 420000, 510000, 390000, 460000, 520000];
  const pkg    = [210000, 280000, 320000, 290000, 350000, 380000];
  const lab    = [95000,  110000, 130000, 105000, 125000, 140000];

  _spendChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: months,
      datasets: [
        { label: 'Chemicals',   data: chem, backgroundColor: solid('cyan',   0.7), borderRadius: 4 },
        { label: 'Packaging',   data: pkg,  backgroundColor: solid('violet', 0.7), borderRadius: 4 },
        { label: 'Lab Supplies',data: lab,  backgroundColor: solid('emerald',0.7), borderRadius: 4 },
      ],
    },
    options: {
      ...CHART_DEFAULTS,
      scales: {
        x: { stacked: true, grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8b9cc8', font: { size: 11 } } },
        y: { stacked: true, grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8b9cc8', font: { size: 11 }, callback: v => '₹' + (v/1000) + 'K' } },
      },
      plugins: { legend: { display: true, labels: { color: '#8b9cc8', font: { size: 11 }, boxWidth: 10 } }, tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ₹${(ctx.raw/1000).toFixed(0)}K` } } },
    },
  });

  // Build legend
  const legend = document.getElementById('spend-legend');
  if (legend) {
    legend.innerHTML = [['cyan','Chemicals'],['violet','Packaging'],['emerald','Lab Supplies']].map(([color, label]) =>
      `<div class="legend-item"><div class="legend-dot" style="background:${solid(color)}"></div>${label}</div>`
    ).join('');
  }
}

function _renderInventoryDonut() {
  const ctx = document.getElementById('inventoryDonut');
  if (!ctx) return;
  if (_inventoryDonut) _inventoryDonut.destroy();

  const counts = { critical:0, low:0, normal:0, overstock:0 };
  window.inventoryData.forEach(i => counts[getStockStatus(i)]++);

  _inventoryDonut = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Critical', 'Low', 'Normal', 'Overstock'],
      datasets: [{
        data: [counts.critical, counts.low, counts.normal, counts.overstock],
        backgroundColor: [solid('rose',0.8), solid('amber',0.8), solid('emerald',0.8), solid('indigo',0.8)],
        borderColor: ['#070c1a'],
        borderWidth: 2,
        hoverOffset: 4,
      }],
    },
    options: {
      ...CHART_DEFAULTS,
      cutout: '68%',
      plugins: {
        legend: { display: true, position: 'bottom', labels: { color: '#8b9cc8', font: { size: 11 }, boxWidth: 10, padding: 16 } },
        tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw} items` } },
      },
    },
  });
}

/* ──────────────────────────────────────── ANALYTICS CHARTS ────── */
window.renderAnalyticsCharts = function() {
  _renderTrendChart();
  _renderVendorRadar();
  _renderCategoryBar();
  _renderLeadTimeChart();
};

function _renderTrendChart() {
  const ctx = document.getElementById('trendChart');
  if (!ctx) return;
  if (_trendChart) _trendChart.destroy();

  const months = ['Nov 25','Dec 25','Jan 26','Feb 26','Mar 26','Apr 26'];
  const spend  = [685000, 810000, 960000, 784000, 935000, 1040000];
  const savings= [120000, 145000, 180000, 140000, 165000, 195000];

  _trendChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: months,
      datasets: [
        {
          label: 'Total Spend',
          data: spend,
          borderColor: solid('cyan'),
          backgroundColor: solid('cyan', 0.08),
          borderWidth: 2,
          tension: 0.4,
          fill: true,
          pointBackgroundColor: solid('cyan'),
          pointRadius: 4,
        },
        {
          label: 'Savings vs Manual',
          data: savings,
          borderColor: solid('emerald'),
          backgroundColor: solid('emerald', 0.08),
          borderWidth: 2,
          tension: 0.4,
          fill: true,
          pointBackgroundColor: solid('emerald'),
          pointRadius: 4,
        },
      ],
    },
    options: {
      ...CHART_DEFAULTS,
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8b9cc8', font: { size: 11 } } },
        y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8b9cc8', font: { size: 11 }, callback: v => '₹' + (v/1000) + 'K' } },
      },
      plugins: {
        legend: { display: true, labels: { color: '#8b9cc8', font: { size: 11 }, boxWidth: 10 } },
        tooltip: { callbacks: { label: ctx => ` ${ctx.dataset.label}: ₹${(ctx.raw/1000).toFixed(0)}K` } },
      },
    },
  });
}

function _renderVendorRadar() {
  const ctx = document.getElementById('vendorRadar');
  if (!ctx) return;
  if (_vendorRadar) _vendorRadar.destroy();

  // Top 5 vendors by rating
  const top5 = [...window.vendorData].sort((a,b) => b.rating - a.rating).slice(0,3);

  _vendorRadar = new Chart(ctx, {
    type: 'radar',
    data: {
      labels: ['Rating', 'Price Score', 'Delivery Rate', 'Lead Time (inv)', 'Orders'],
      datasets: top5.map((v, i) => {
        const colorKey = ['cyan','violet','emerald'][i];
        return {
          label: v.name.split(' ')[0],
          data: [
            v.rating * 20,
            v.priceScore,
            v.onTimeDelivery,
            (1 - v.leadTime / 21) * 100,
            Math.min(100, v.totalOrders / 2.5),
          ],
          backgroundColor: solid(colorKey, 0.15),
          borderColor: solid(colorKey),
          borderWidth: 2,
          pointBackgroundColor: solid(colorKey),
          pointRadius: 3,
        };
      }),
    },
    options: {
      ...CHART_DEFAULTS,
      scales: {
        r: {
          grid: { color: 'rgba(255,255,255,0.06)' },
          angleLines: { color: 'rgba(255,255,255,0.06)' },
          ticks: { display: false },
          pointLabels: { color: '#8b9cc8', font: { size: 10 } },
        },
      },
      plugins: { legend: { display: true, labels: { color: '#8b9cc8', font: { size: 11 }, boxWidth: 8 } } },
    },
  });
}

function _renderCategoryBar() {
  const ctx = document.getElementById('categoryBar');
  if (!ctx) return;
  if (_categoryBar) _categoryBar.destroy();

  const categories = ['Chemicals', 'Packaging', 'Lab Supplies'];
  const data = categories.map(cat => {
    const items = window.inventoryData.filter(i => i.category === cat);
    return items.reduce((s, i) => s + i.currentStock * i.unitPrice, 0);
  });

  _categoryBar = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: categories,
      datasets: [{
        data,
        backgroundColor: [solid('cyan',0.7), solid('violet',0.7), solid('emerald',0.7)],
        borderRadius: 8,
        borderSkipped: false,
      }],
    },
    options: {
      ...CHART_DEFAULTS,
      indexAxis: 'y',
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8b9cc8', font: { size: 11 }, callback: v => '₹' + (v/1e5).toFixed(1) + 'L' } },
        y: { grid: { display: false }, ticks: { color: '#f0f4ff', font: { size: 12, weight: '600' } } },
      },
      plugins: { tooltip: { callbacks: { label: ctx => ` Current Value: ₹${(ctx.raw/1e5).toFixed(2)}L` } } },
    },
  });
}

function _renderLeadTimeChart() {
  const ctx = document.getElementById('leadTimeChart');
  if (!ctx) return;
  if (_leadTimeChart) _leadTimeChart.destroy();

  const vendors = window.vendorData.slice(0, 8);
  const labels  = vendors.map(v => v.name.split(' ')[0]);
  const data    = vendors.map(v => v.leadTime);

  _leadTimeChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Lead Time (days)',
        data,
        backgroundColor: data.map(d => d <= 5 ? solid('emerald',0.7) : d <= 10 ? solid('amber',0.7) : solid('rose',0.7)),
        borderRadius: 6,
        borderSkipped: false,
      }],
    },
    options: {
      ...CHART_DEFAULTS,
      scales: {
        x: { grid: { display: false }, ticks: { color: '#8b9cc8', font: { size: 10 } } },
        y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8b9cc8', stepSize: 5 }, min: 0 },
      },
      plugins: { tooltip: { callbacks: { label: ctx => ` ${ctx.raw} days` } } },
    },
  });
}

/* ──────────────────────────────────────── BLOCKCHAIN TAB ─────── */
window.renderBlockchainTab = function() {
  const tbody = document.getElementById('tx-body');
  if (!tbody) return;

  if (!window.txData.length) {
    tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state"><p>No blockchain transactions yet</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = window.txData.map(tx => `
    <tr>
      <td><a class="tx-hash" href="https://testnet.algoexplorer.io/tx/${tx.hash}" target="_blank">${tx.id}...</a></td>
      <td style="font-family:monospace;font-size:12px;color:var(--cyan)">${tx.poId}</td>
      <td style="font-size:12px">${tx.vendor}</td>
      <td style="font-weight:700">${fmtINR(tx.amount)}</td>
      <td><span class="tx-status ${tx.status}">${tx.status === 'confirmed' ? '✅ Confirmed' : '⏳ Pending'}</span></td>
      <td style="font-family:monospace;font-size:12px">#${tx.block.toLocaleString()}</td>
      <td style="font-size:12px">${fmtTime(tx.timestamp)}</td>
      <td><button class="action-btn" onclick="window.open('https://testnet.algoexplorer.io/tx/${tx.hash}','_blank')">View</button></td>
    </tr>
  `).join('');

  // Update chain stats
  const confirmed = window.txData.filter(t => t.status === 'confirmed').length;
  const pending   = window.ordersData.filter(o => o.status === 'Approved' && !o.txHash).length;
  const anchored  = window.ordersData.filter(o => !!o.txHash).length;
  const val       = window.txData.reduce((s, t) => s + t.amount, 0);

  ['chain-anchored','chain-confirmed','chain-pending','chain-value'].forEach((id, i) => {
    const el = document.getElementById(id);
    if (el) el.textContent = [anchored, confirmed, pending, fmtINR(val)][i];
  });
};

console.log('[MedCore] Charts module loaded');
