/**
 * data.js — Static seed data for MedCore India Procurement Agent
 * Inventory, Vendors, and Purchase Orders
 */

/* ============================================================
   INVENTORY DATA — 30 items across 3 categories
   ============================================================ */
window.inventoryData = [
  // --- CHEMICALS (10 items) ---
  { id: 'C001', name: 'Sodium Chloride (NaCl)', sku: 'CHEM-NaCl-001', category: 'Chemicals', unit: 'kg', currentStock: 480, reorderPoint: 200, maxStock: 1000, unitPrice: 45, vendorId: 'V001', leadDays: 3 },
  { id: 'C002', name: 'Ethanol 99.9%', sku: 'CHEM-ETH-001', category: 'Chemicals', unit: 'L', currentStock: 85, reorderPoint: 150, maxStock: 500, unitPrice: 180, vendorId: 'V002', leadDays: 5 },
  { id: 'C003', name: 'Hydrochloric Acid (HCl)', sku: 'CHEM-HCl-001', category: 'Chemicals', unit: 'L', currentStock: 35, reorderPoint: 80, maxStock: 300, unitPrice: 220, vendorId: 'V001', leadDays: 4 },
  { id: 'C004', name: 'Sodium Hydroxide (NaOH)', sku: 'CHEM-NaOH-001', category: 'Chemicals', unit: 'kg', currentStock: 320, reorderPoint: 100, maxStock: 600, unitPrice: 95, vendorId: 'V003', leadDays: 3 },
  { id: 'C005', name: 'Acetonitrile HPLC Grade', sku: 'CHEM-ACN-001', category: 'Chemicals', unit: 'L', currentStock: 22, reorderPoint: 60, maxStock: 200, unitPrice: 850, vendorId: 'V002', leadDays: 7 },
  { id: 'C006', name: 'Methanol AR Grade', sku: 'CHEM-METH-001', category: 'Chemicals', unit: 'L', currentStock: 140, reorderPoint: 120, maxStock: 400, unitPrice: 320, vendorId: 'V002', leadDays: 5 },
  { id: 'C007', name: 'Potassium Phosphate', sku: 'CHEM-KP-001', category: 'Chemicals', unit: 'kg', currentStock: 55, reorderPoint: 50, maxStock: 250, unitPrice: 410, vendorId: 'V003', leadDays: 4 },
  { id: 'C008', name: 'Citric Acid Monohydrate', sku: 'CHEM-CA-001', category: 'Chemicals', unit: 'kg', currentStock: 600, reorderPoint: 200, maxStock: 800, unitPrice: 130, vendorId: 'V001', leadDays: 2 },
  { id: 'C009', name: 'Magnesium Stearate', sku: 'CHEM-MgSt-001', category: 'Chemicals', unit: 'kg', currentStock: 180, reorderPoint: 100, maxStock: 500, unitPrice: 260, vendorId: 'V004', leadDays: 6 },
  { id: 'C010', name: 'Titanium Dioxide', sku: 'CHEM-TiO2-001', category: 'Chemicals', unit: 'kg', currentStock: 8, reorderPoint: 40, maxStock: 200, unitPrice: 580, vendorId: 'V004', leadDays: 8 },

  // --- PACKAGING (10 items) ---
  { id: 'P001', name: 'HDPE Bottles 250ml', sku: 'PKG-HDPE-250', category: 'Packaging', unit: 'units', currentStock: 12000, reorderPoint: 5000, maxStock: 30000, unitPrice: 8, vendorId: 'V005', leadDays: 7 },
  { id: 'P002', name: 'Blister Foil PVC 250µm', sku: 'PKG-BLF-001', category: 'Packaging', unit: 'roll', currentStock: 18, reorderPoint: 30, maxStock: 100, unitPrice: 4200, vendorId: 'V006', leadDays: 10 },
  { id: 'P003', name: 'Tamper-Evident Caps', sku: 'PKG-TEC-001', category: 'Packaging', unit: 'units', currentStock: 45000, reorderPoint: 20000, maxStock: 100000, unitPrice: 1.2, vendorId: 'V005', leadDays: 6 },
  { id: 'P004', name: 'Amber Glass Vials 10ml', sku: 'PKG-AGV-10', category: 'Packaging', unit: 'units', currentStock: 3200, reorderPoint: 5000, maxStock: 20000, unitPrice: 22, vendorId: 'V007', leadDays: 12 },
  { id: 'P005', name: 'Shrink Labels (Pharma)', sku: 'PKG-SHL-001', category: 'Packaging', unit: 'roll', currentStock: 8, reorderPoint: 20, maxStock: 80, unitPrice: 1800, vendorId: 'V006', leadDays: 8 },
  { id: 'P006', name: 'Cartonboard 400gsm', sku: 'PKG-CB-400', category: 'Packaging', unit: 'sheet', currentStock: 2200, reorderPoint: 1000, maxStock: 8000, unitPrice: 18, vendorId: 'V008', leadDays: 5 },
  { id: 'P007', name: 'Desiccant Sachets 1g', sku: 'PKG-DES-001', category: 'Packaging', unit: 'units', currentStock: 95000, reorderPoint: 50000, maxStock: 200000, unitPrice: 0.5, vendorId: 'V005', leadDays: 4 },
  { id: 'P008', name: 'Induction Seal Liner', sku: 'PKG-ISL-001', category: 'Packaging', unit: 'units', currentStock: 28000, reorderPoint: 15000, maxStock: 80000, unitPrice: 2.8, vendorId: 'V005', leadDays: 5 },
  { id: 'P009', name: 'Cold Form Foil (Alu-Alu)', sku: 'PKG-CFF-001', category: 'Packaging', unit: 'kg', currentStock: 380, reorderPoint: 200, maxStock: 1000, unitPrice: 890, vendorId: 'V006', leadDays: 14 },
  { id: 'P010', name: 'Insert Leaflets (A5 4-fold)', sku: 'PKG-IL-001', category: 'Packaging', unit: 'units', currentStock: 52000, reorderPoint: 20000, maxStock: 150000, unitPrice: 0.9, vendorId: 'V008', leadDays: 6 },

  // --- LAB SUPPLIES (10 items) ---
  { id: 'L001', name: 'Nitrile Gloves M (100pk)', sku: 'LAB-NTG-M', category: 'Lab Supplies', unit: 'box', currentStock: 42, reorderPoint: 20, maxStock: 100, unitPrice: 480, vendorId: 'V009', leadDays: 3 },
  { id: 'L002', name: 'HPLC Columns C18 150mm', sku: 'LAB-HPLC-C18', category: 'Lab Supplies', unit: 'units', currentStock: 4, reorderPoint: 6, maxStock: 20, unitPrice: 12500, vendorId: 'V010', leadDays: 14 },
  { id: 'L003', name: 'pH Buffer Solution 4.0', sku: 'LAB-PHB-4', category: 'Lab Supplies', unit: 'L', currentStock: 28, reorderPoint: 15, maxStock: 60, unitPrice: 350, vendorId: 'V009', leadDays: 3 },
  { id: 'L004', name: 'Micropipette Tips 1000µL', sku: 'LAB-MPT-1000', category: 'Lab Supplies', unit: 'box', currentStock: 85, reorderPoint: 30, maxStock: 200, unitPrice: 280, vendorId: 'V009', leadDays: 4 },
  { id: 'L005', name: 'Lab Coat (White, L)', sku: 'LAB-LC-WL', category: 'Lab Supplies', unit: 'units', currentStock: 12, reorderPoint: 10, maxStock: 40, unitPrice: 650, vendorId: 'V011', leadDays: 5 },
  { id: 'L006', name: 'Sterile Petri Dishes 90mm', sku: 'LAB-SPD-90', category: 'Lab Supplies', unit: 'pack', currentStock: 240, reorderPoint: 100, maxStock: 600, unitPrice: 95, vendorId: 'V009', leadDays: 3 },
  { id: 'L007', name: 'UV Spectrophotometer Cuvettes', sku: 'LAB-UVC-001', category: 'Lab Supplies', unit: 'box', currentStock: 16, reorderPoint: 10, maxStock: 50, unitPrice: 420, vendorId: 'V010', leadDays: 7 },
  { id: 'L008', name: 'Membrane Filters 0.22µm', sku: 'LAB-MF-022', category: 'Lab Supplies', unit: 'pack', currentStock: 38, reorderPoint: 25, maxStock: 120, unitPrice: 1100, vendorId: 'V010', leadDays: 10 },
  { id: 'L009', name: 'Analytical Balance Weights', sku: 'LAB-ABW-001', category: 'Lab Supplies', unit: 'set', currentStock: 5, reorderPoint: 3, maxStock: 15, unitPrice: 3800, vendorId: 'V012', leadDays: 21 },
  { id: 'L010', name: 'Microbiology Culture Media', sku: 'LAB-MCM-001', category: 'Lab Supplies', unit: 'kg', currentStock: 18, reorderPoint: 10, maxStock: 50, unitPrice: 2200, vendorId: 'V010', leadDays: 7 },
];

/* ============================================================
   VENDOR DATA — 12 certified suppliers
   ============================================================ */
window.vendorData = [
  { id: 'V001', name: 'Chemco Pharma Reagents', location: 'Mumbai, MH', categories: ['Chemicals'], rating: 4.8, leadTime: 3, priceScore: 92, deliveryRate: 98, certifications: ['ISO 9001', 'GMP', 'FSSAI'], contactPerson: 'Rajesh Mehta', phone: '+91 98765 43210', email: 'rajesh@chemcopharma.in', totalOrders: 145, onTimeDelivery: 98 },
  { id: 'V002', name: 'SolvChem Industries', location: 'Pune, MH', categories: ['Chemicals'], rating: 4.6, leadTime: 5, priceScore: 88, deliveryRate: 94, certifications: ['ISO 9001', 'REACH'], contactPerson: 'Priya Shah', phone: '+91 97654 32109', email: 'priya@solvchem.com', totalOrders: 98, onTimeDelivery: 94 },
  { id: 'V003', name: 'PharmaBase Raw Materials', location: 'Ahmedabad, GJ', categories: ['Chemicals'], rating: 4.9, leadTime: 4, priceScore: 95, deliveryRate: 99, certifications: ['ISO 9001', 'GMP', 'WHO-GMP', 'CEP'], contactPerson: 'Amit Patel', phone: '+91 96543 21098', email: 'amit@pharmacbase.in', totalOrders: 212, onTimeDelivery: 99 },
  { id: 'V004', name: 'SpeciChem Gujarat', location: 'Vadodara, GJ', categories: ['Chemicals'], rating: 4.4, leadTime: 6, priceScore: 82, deliveryRate: 91, certifications: ['ISO 9001', 'BIS'], contactPerson: 'Neha Desai', phone: '+91 95432 10987', email: 'neha@specichem.in', totalOrders: 67, onTimeDelivery: 91 },
  { id: 'V005', name: 'PharmaPackage Solutions', location: 'Navi Mumbai, MH', categories: ['Packaging'], rating: 4.7, leadTime: 5, priceScore: 90, deliveryRate: 97, certifications: ['ISO 9001', 'ISO 15378', 'GMP'], contactPerson: 'Sanjay Kulkarni', phone: '+91 94321 09876', email: 'sanjay@pharmapkg.in', totalOrders: 178, onTimeDelivery: 97 },
  { id: 'V006', name: 'FoilTech Packaging', location: 'Daman', categories: ['Packaging'], rating: 4.5, leadTime: 10, priceScore: 86, deliveryRate: 93, certifications: ['ISO 9001', 'ISO 15378'], contactPerson: 'Kavita Nair', phone: '+91 93210 98765', email: 'kavita@foiltech.in', totalOrders: 89, onTimeDelivery: 93 },
  { id: 'V007', name: 'VitroGlass India', location: 'Delhi, DL', categories: ['Packaging'], rating: 4.3, leadTime: 12, priceScore: 80, deliveryRate: 89, certifications: ['ISO 9001', 'BIS', 'USP Type I'], contactPerson: 'Vikram Singh', phone: '+91 92109 87654', email: 'vikram@vitroglass.in', totalOrders: 54, onTimeDelivery: 89 },
  { id: 'V008', name: 'PrintPack Commercial', location: 'Thane, MH', categories: ['Packaging'], rating: 4.6, leadTime: 5, priceScore: 89, deliveryRate: 96, certifications: ['ISO 9001', 'FSC'], contactPerson: 'Meenal Joshi', phone: '+91 91098 76543', email: 'meenal@printpack.com', totalOrders: 134, onTimeDelivery: 96 },
  { id: 'V009', name: 'LabEquip Direct', location: 'Bangalore, KA', categories: ['Lab Supplies'], rating: 4.8, leadTime: 3, priceScore: 93, deliveryRate: 98, certifications: ['ISO 9001', 'CE Mark'], contactPerson: 'Anand Kumar', phone: '+91 90987 65432', email: 'anand@labequip.in', totalOrders: 201, onTimeDelivery: 98 },
  { id: 'V010', name: 'Analytical Sciences Pvt', location: 'Hyderabad, TS', categories: ['Lab Supplies'], rating: 4.9, leadTime: 8, priceScore: 91, deliveryRate: 97, certifications: ['ISO 17025', 'NABL', 'cGMP'], contactPerson: 'Sudha Reddy', phone: '+91 89876 54321', email: 'sudha@anasci.in', totalOrders: 156, onTimeDelivery: 97 },
  { id: 'V011', name: 'SafetyFirst India', location: 'Chennai, TN', categories: ['Lab Supplies'], rating: 4.2, leadTime: 5, priceScore: 85, deliveryRate: 92, certifications: ['ISO 9001', 'OEKO-TEX'], contactPerson: 'Raman Iyer', phone: '+91 88765 43210', email: 'raman@safetyfirst.in', totalOrders: 43, onTimeDelivery: 92 },
  { id: 'V012', name: 'Precision Instruments Co', location: 'Mumbai, MH', categories: ['Lab Supplies'], rating: 4.7, leadTime: 14, priceScore: 87, deliveryRate: 95, certifications: ['ISO 9001', 'NABL', 'OIML'], contactPerson: 'Deepak Bose', phone: '+91 87654 32109', email: 'deepak@precisioninst.in', totalOrders: 31, onTimeDelivery: 95 },
];

/* ============================================================
   PURCHASE ORDER DATA — seeded orders
   ============================================================ */
window.ordersData = [
  {
    id: 'PO-2026-0041',
    createdAt: new Date(Date.now() - 1000 * 60 * 12),
    vendorId: 'V002',
    status: 'Pending Approval',
    items: [{ itemId: 'C002', name: 'Ethanol 99.9%', qty: 200, unit: 'L', unitPrice: 180 }, { itemId: 'C005', name: 'Acetonitrile HPLC Grade', qty: 60, unit: 'L', unitPrice: 850 }],
    totalAmount: 87000,
    agentGenerated: true,
    priority: 'High',
    notes: 'Auto-generated: Critical stock levels detected for Ethanol and Acetonitrile',
    txHash: null,
    blockNum: null,
    deliveryDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7),
  },
  {
    id: 'PO-2026-0040',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 3),
    vendorId: 'V001',
    status: 'Blockchain Confirmed',
    items: [{ itemId: 'C003', name: 'Hydrochloric Acid (HCl)', qty: 150, unit: 'L', unitPrice: 220 }],
    totalAmount: 33000,
    agentGenerated: true,
    priority: 'Critical',
    notes: 'Auto-generated: Stock below 30% threshold. Express procurement triggered.',
    txHash: 'XE7K2A3M9FQPT8RLNVBD5CZYW1HGSO6JU4I0',
    blockNum: 47892341,
    deliveryDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 4),
  },
  {
    id: 'PO-2026-0039',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 8),
    vendorId: 'V006',
    status: 'Approved',
    items: [{ itemId: 'P002', name: 'Blister Foil PVC 250µm', qty: 40, unit: 'roll', unitPrice: 4200 }, { itemId: 'P005', name: 'Shrink Labels (Pharma)', qty: 30, unit: 'roll', unitPrice: 1800 }],
    totalAmount: 222000,
    agentGenerated: true,
    priority: 'High',
    notes: 'Auto-generated: Packaging stock below reorder point for Q2 production run.',
    txHash: null,
    blockNum: null,
    deliveryDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14),
  },
  {
    id: 'PO-2026-0038',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
    vendorId: 'V010',
    status: 'Blockchain Confirmed',
    items: [{ itemId: 'L002', name: 'HPLC Columns C18 150mm', qty: 8, unit: 'units', unitPrice: 12500 }, { itemId: 'L008', name: 'Membrane Filters 0.22µm', qty: 40, unit: 'pack', unitPrice: 1100 }],
    totalAmount: 144000,
    agentGenerated: false,
    priority: 'Medium',
    notes: 'Manual PO raised by procurement team for Q2 analytical lab refurbishment.',
    txHash: 'TM4R8VNPBQ2ZFKDJS7OGLEY5XHCAW39I1U6',
    blockNum: 47890128,
    deliveryDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 18),
  },
  {
    id: 'PO-2026-0037',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 36),
    vendorId: 'V005',
    status: 'Delivered',
    items: [{ itemId: 'P001', name: 'HDPE Bottles 250ml', qty: 15000, unit: 'units', unitPrice: 8 }, { itemId: 'P003', name: 'Tamper-Evident Caps', qty: 15000, unit: 'units', unitPrice: 1.2 }],
    totalAmount: 138000,
    agentGenerated: true,
    priority: 'Normal',
    notes: 'Auto-generated: Routine restocking for primary packaging.',
    txHash: 'KP6I1XNMV0ZTRCJAQ8FHDWBEY42ULS573GO',
    blockNum: 47888012,
    deliveryDate: new Date(Date.now() - 1000 * 60 * 60 * 2),
  },
];

/* ============================================================
   NOTIFICATION DATA
   ============================================================ */
window.notificationsData = [];

/* ============================================================
   BLOCKCHAIN TX DATA
   ============================================================ */
window.txData = [
  { id: 'XE7K2A3M9FQ', poId: 'PO-2026-0040', vendor: 'Chemco Pharma Reagents', amount: 33000, status: 'confirmed', block: 47892341, timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3 + 15000), hash: 'XE7K2A3M9FQPT8RLNVBD5CZYW1HGSO6JU4I0' },
  { id: 'TM4R8VNPBQ2', poId: 'PO-2026-0038', vendor: 'Analytical Sciences Pvt', amount: 144000, status: 'confirmed', block: 47890128, timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 + 20000), hash: 'TM4R8VNPBQ2ZFKDJS7OGLEY5XHCAW39I1U6' },
  { id: 'KP6I1XNMV0Z', poId: 'PO-2026-0037', vendor: 'PharmaPackage Solutions', amount: 138000, status: 'confirmed', block: 47888012, timestamp: new Date(Date.now() - 1000 * 60 * 60 * 36 + 25000), hash: 'KP6I1XNMV0ZTRCJAQ8FHDWBEY42ULS573GO' },
];

/* ============================================================
   HELPER UTILITIES
   ============================================================ */

/** Compute stock status from item */
window.getStockStatus = function(item) {
  const pct = item.currentStock / item.reorderPoint;
  if (item.currentStock < item.reorderPoint * 0.3) return 'critical';
  if (item.currentStock <= item.reorderPoint) return 'low';
  if (item.currentStock > item.maxStock * 0.9) return 'overstock';
  return 'normal';
};

/** Find vendor by id */
window.getVendor = function(id) {
  return window.vendorData.find(v => v.id === id) || { name: '—' };
};

/** Format INR currency */
window.fmtINR = function(val) {
  if (val >= 1e7) return '₹' + (val / 1e7).toFixed(1) + 'Cr';
  if (val >= 1e5) return '₹' + (val / 1e5).toFixed(1) + 'L';
  if (val >= 1000) return '₹' + (val / 1000).toFixed(1) + 'K';
  return '₹' + val.toLocaleString('en-IN');
};

/** Format date/time */
window.fmtDate = function(d) {
  return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

window.fmtTime = function(d) {
  const now = new Date();
  const dt  = new Date(d);
  const diff = Math.floor((now - dt) / 1000);
  if (diff < 60) return diff + 's ago';
  if (diff < 3600) return Math.floor(diff / 60) + 'm ago';
  if (diff < 86400) return Math.floor(diff / 3600) + 'h ago';
  return Math.floor(diff / 86400) + 'd ago';
};

/** Get PO status badge class */
window.statusClass = function(status) {
  const map = {
    'Draft': 'draft',
    'Pending Approval': 'pending',
    'Approved': 'approved',
    'Blockchain Confirmed': 'confirmed',
    'Delivered': 'delivered',
    'Cancelled': 'cancelled',
  };
  return map[status] || 'draft';
};

/** Generate a random alphanumeric Algorand-style TX ID */
window.genTxId = function() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return Array.from({ length: 40 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

/** Generate a new PO ID */
window.genPoId = function() {
  const year = new Date().getFullYear();
  const max = window.ordersData.reduce((acc, o) => {
    const n = parseInt(o.id.split('-')[2]);
    return n > acc ? n : acc;
  }, 0);
  return `PO-${year}-${String(max + 1).padStart(4, '0')}`;
};

console.log('[MedCore] Data module loaded:', inventoryData.length, 'items,', vendorData.length, 'vendors,', ordersData.length, 'POs');
