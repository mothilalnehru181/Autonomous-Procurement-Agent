/**
 * algorand.js — Algorand SDK interface for MedCore procurement agent
 * Handles wallet connection, transaction anchoring, and blockchain queries
 */

window.AlgorandModule = (function () {
  let _connected   = false;
  let _walletAddr  = null;
  let _balance     = 0;
  let _mockRound   = 47892341;

  /* ──────────────────────────────────────── PUBLIC API ─────────────── */

  /** Open the wallet connect modal */
  function connectWallet() {
    openModal('wallet-modal');
  }

  /** Connect via demo wallet (simulated testnet account) */
  function connectDemoWallet() {
    closeModal('wallet-modal');

    // Simulate SDK account generation
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    _walletAddr  = Array.from({ length: 58 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
    _balance     = (Math.random() * 400 + 50).toFixed(3);
    _connected   = true;

    _updateWalletUI();
    showToast('Wallet connected — Algorand Testnet (demo mode)', 'success');
    addConsoleLog('🔗 Algorand wallet connected: ' + _walletAddr.slice(0, 10) + '...', 'success');
  }

  /** Anchor a PO hash to Algorand (simulated) */
  async function anchorPO(poId) {
    if (!_connected) {
      showToast('Connect your Algorand wallet first', 'warning');
      connectWallet();
      return null;
    }

    const po = window.ordersData.find(o => o.id === poId);
    if (!po) { showToast('Purchase order not found', 'error'); return null; }

    showToast('Broadcasting transaction to Algorand Testnet...', 'info');
    addConsoleLog(`📡 Anchoring PO ${poId} to Algorand blockchain...`, 'info');

    // Simulate network latency
    await _sleep(1800 + Math.random() * 1200);

    const txHash = genTxId();
    _mockRound  += Math.floor(Math.random() * 3) + 1;
    const block  = _mockRound;

    // Update PO
    po.txHash    = txHash;
    po.blockNum  = block;
    po.status    = 'Blockchain Confirmed';

    // Add to tx history
    const vendor = getVendor(po.vendorId);
    window.txData.unshift({
      id:        txHash.slice(0, 10),
      poId:      poId,
      vendor:    vendor.name,
      amount:    po.totalAmount,
      status:    'confirmed',
      block:     block,
      timestamp: new Date(),
      hash:      txHash,
    });

    showToast(`✅ PO ${poId} anchored — Block #${block}`, 'success');
    addConsoleLog(`✅ TX confirmed: ${txHash.slice(0, 16)}... → Block #${block}`, 'success');

    _updateChainStats();
    renderOrders();
    renderBlockchainTab();
    updateDashboardKPIs();

    return txHash;
  }

  /** Anchor a demo transaction (from blockchain tab button) */
  async function anchorDemoTx() {
    // Find any PO that isn't yet on-chain
    const po = window.ordersData.find(o => !o.txHash && o.status !== 'Draft');
    if (!po) {
      showToast('No pending POs to anchor — all are confirmed or draft', 'info');
      return;
    }
    await anchorPO(po.id);
  }

  /** Query simulated on-chain status of a tx */
  async function queryTx(txHash) {
    await _sleep(600);
    const tx = window.txData.find(t => t.hash === txHash);
    if (!tx) return null;
    return { confirmed: true, block: tx.block, timestamp: tx.timestamp };
  }

  function isConnected()  { return _connected; }
  function getAddress()   { return _walletAddr; }
  function getBalance()   { return _balance; }

  /* ──────────────────────────────────────── PRIVATE ─────────────── */

  function _updateWalletUI() {
    const short = _walletAddr ? _walletAddr.slice(0, 6) + '...' + _walletAddr.slice(-4) : 'Not Connected';

    document.getElementById('wallet-short').textContent       = short;
    document.getElementById('wallet-address-display').textContent = _walletAddr || 'Not connected — Demo mode active';
    document.getElementById('algo-balance').textContent       = _connected ? _balance + ' ALGO' : '—';

    const btn = document.getElementById('connect-wallet-btn');
    btn.textContent = _connected ? '✓ ' + short : 'Connect Wallet';
    btn.classList.toggle('connected', _connected);
  }

  function _updateChainStats() {
    const confirmed = window.txData.filter(t => t.status === 'confirmed').length;
    const pending   = window.ordersData.filter(o => o.status === 'Approved').length;
    const anchored  = window.ordersData.filter(o => !!o.txHash).length;
    const val       = window.txData.reduce((s, t) => s + t.amount, 0);

    _setText('chain-anchored', anchored);
    _setText('chain-confirmed', confirmed);
    _setText('chain-pending', pending);
    _setText('chain-value', fmtINR(val));
    _setText('kpi-chain-val', confirmed);
  }

  function _setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function _sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  /* ──────────────────────────────────────── INIT ─────────────── */
  function init() {
    _updateChainStats();
  }

  return { connectWallet, connectDemoWallet, anchorPO, anchorDemoTx, queryTx, isConnected, getAddress, getBalance, init };
})();

/* ── Global bindings ── */
window.connectWallet         = () => AlgorandModule.connectWallet();
window.connectDemoWallet     = () => AlgorandModule.connectDemoWallet();
window.anchorPO              = (id) => AlgorandModule.anchorPO(id);
window.anchorDemoTx          = () => AlgorandModule.anchorDemoTx();

console.log('[MedCore] Algorand module loaded');
