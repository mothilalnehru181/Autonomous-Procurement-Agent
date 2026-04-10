/**
 * ui.js — UI utilities: modals, toasts, tabs, header, search, notifications
 */

/* ======================================================
   MODAL MANAGEMENT
   ====================================================== */
window.openModal = function(id) {
  const el = document.getElementById(id);
  if (el) { el.classList.add('open'); document.body.style.overflow = 'hidden'; }
};

window.closeModal = function(id) {
  const el = document.getElementById(id);
  if (el) { el.classList.remove('open'); document.body.style.overflow = ''; }
};

/* ======================================================
   TOAST NOTIFICATIONS
   ====================================================== */
window.showToast = function(msg, type = 'info', duration = 4000) {
  const container = document.getElementById('toast-container');
  const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 350);
  }, duration);
};

/* ======================================================
   TAB NAVIGATION
   ====================================================== */
const TAB_NAMES = {
  overview: 'Overview',
  inventory: 'Inventory Management',
  vendors:   'Vendor Network',
  orders:    'Purchase Orders',
  agent:     'Agent Console',
  blockchain:'Blockchain Ledger',
  analytics: 'Analytics & Insights',
};

window.switchTab = function(tabName) {
  // Hide all tab contents
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  // Activate the requested tab
  const content = document.getElementById('tab-' + tabName);
  const navItem = document.getElementById('nav-' + tabName);
  if (content) content.classList.add('active');
  if (navItem) navItem.classList.add('active');

  // Update breadcrumb
  const bc = document.getElementById('breadcrumb');
  if (bc) bc.textContent = TAB_NAMES[tabName] || tabName;

  // Close notifications panel
  const np = document.getElementById('notification-panel');
  if (np) np.classList.add('hidden');

  // Lazy-render when switching to analytics/blockchain
  if (tabName === 'analytics') { setTimeout(renderAnalyticsCharts, 100); }
  if (tabName === 'blockchain') renderBlockchainTab();
};

// Wire up nav items
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.nav-item[data-tab]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      switchTab(el.dataset.tab);
    });
  });
});

/* ======================================================
   HEADER CLOCK
   ====================================================== */
function updateClock() {
  const el = document.getElementById('header-time');
  if (el) {
    const now = new Date();
    el.textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }) + ' IST';
  }
}
setInterval(updateClock, 1000);
updateClock();

/* ======================================================
   NOTIFICATIONS
   ====================================================== */
window.toggleNotifications = function() {
  const panel = document.getElementById('notification-panel');
  panel.classList.toggle('hidden');
};

window.clearNotifications = function() {
  window.notificationsData = [];
  renderNotifications();
  document.getElementById('notif-dot').classList.remove('visible');
};

window.addNotification = function(icon, msg, type = 'info') {
  window.notificationsData.unshift({ icon, msg, type, time: new Date() });
  renderNotifications();
  document.getElementById('notif-dot').classList.add('visible');
  // Update badge
  const badge = document.getElementById('alert-badge');
  if (badge) badge.textContent = window.notificationsData.length;
};

function renderNotifications() {
  const list = document.getElementById('notif-list');
  if (!list) return;
  if (!window.notificationsData.length) {
    list.innerHTML = '<div class="empty-state" style="padding:24px"><p>No notifications</p></div>';
    return;
  }
  list.innerHTML = window.notificationsData.map(n => `
    <div class="notif-item">
      <span class="notif-dot-icon">${n.icon}</span>
      <div>
        <div class="notif-text">${n.msg}</div>
        <div class="notif-stamp">${fmtTime(n.time)}</div>
      </div>
    </div>
  `).join('');
}

/* ======================================================
   GLOBAL SEARCH
   ====================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const searchInput = document.getElementById('global-search');
  if (searchInput) {
    let debounce;
    searchInput.addEventListener('input', () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        const q = searchInput.value.trim().toLowerCase();
        if (!q) return;

        // Search inventory
        const invMatch = window.inventoryData.filter(it =>
          it.name.toLowerCase().includes(q) || it.sku.toLowerCase().includes(q)
        );
        if (invMatch.length) {
          switchTab('inventory');
          showToast(`Found ${invMatch.length} inventory match(es) for "${q}"`, 'info', 2500);
          return;
        }

        // Search vendors
        const vMatch = window.vendorData.filter(v => v.name.toLowerCase().includes(q));
        if (vMatch.length) {
          switchTab('vendors');
          showToast(`Found ${vMatch.length} vendor(s) for "${q}"`, 'info', 2500);
          return;
        }

        // Search orders
        const oMatch = window.ordersData.filter(o => o.id.toLowerCase().includes(q));
        if (oMatch.length) {
          switchTab('orders');
          showToast(`Found ${oMatch.length} order(s) for "${q}"`, 'info', 2500);
          return;
        }

        showToast(`No results found for "${q}"`, 'warning', 2500);
      }, 350);
    });
  }
});

/* ======================================================
   HAMBURGER (MOBILE)
   ====================================================== */
document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('hamburger');
  const sidebar = document.getElementById('sidebar');
  if (btn && sidebar) {
    btn.addEventListener('click', () => sidebar.classList.toggle('open'));
  }
});

/* ======================================================
   PARTICLE CANVAS BACKGROUND
   ====================================================== */
(function initParticles() {
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, particles;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  const N = 60;
  particles = Array.from({ length: N }, () => ({
    x:  Math.random() * W,
    y:  Math.random() * H,
    vx: (Math.random() - 0.5) * 0.4,
    vy: (Math.random() - 0.5) * 0.4,
    r:  Math.random() * 1.8 + 0.5,
    alpha: Math.random() * 0.5 + 0.2,
  }));

  function draw() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0,212,255,${p.alpha})`;
      ctx.fill();
    });

    // Draw links
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 120) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(0,212,255,${0.08 * (1 - dist / 120)})`;
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
})();

/* ======================================================
   CONSOLE LOG HELPER
   ====================================================== */
window.addConsoleLog = function(msg, type = 'info') {
  const log = document.getElementById('console-log');
  if (!log) return;
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  const now = new Date();
  const timeStr = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  entry.innerHTML = `<span class="log-time">${timeStr}</span><span class="log-msg">${msg}</span>`;
  log.appendChild(entry);
  log.scrollTop = log.scrollHeight;
};

console.log('[MedCore] UI module loaded');
