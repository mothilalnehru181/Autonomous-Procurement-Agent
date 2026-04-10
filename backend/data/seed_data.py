# backend/data/seed_data.py
"""
In-memory data store.  All modules import `store` and mutate it directly.
No database needed — data lives in RAM for the duration of the server process.
"""
from __future__ import annotations
from datetime import datetime, timedelta
from typing import Any

from backend.models.inventory import InventoryItem
from backend.models.vendor import Vendor
from backend.models.purchase_order import PurchaseOrder, POStatus, POPriority, POLineItem


# ──────────────────────────────────────── INVENTORY ─────────────────────────
_INVENTORY_SEED: list[dict] = [
    # Chemicals
    {"id":"C001","name":"Sodium Chloride (NaCl)","sku":"CHEM-NaCl-001","category":"Chemicals","unit":"kg","current_stock":480,"reorder_point":200,"max_stock":1000,"unit_price":45,"vendor_id":"V001","lead_days":3},
    {"id":"C002","name":"Ethanol 99.9%","sku":"CHEM-ETH-001","category":"Chemicals","unit":"L","current_stock":85,"reorder_point":150,"max_stock":500,"unit_price":180,"vendor_id":"V002","lead_days":5},
    {"id":"C003","name":"Hydrochloric Acid (HCl)","sku":"CHEM-HCl-001","category":"Chemicals","unit":"L","current_stock":35,"reorder_point":80,"max_stock":300,"unit_price":220,"vendor_id":"V001","lead_days":4},
    {"id":"C004","name":"Sodium Hydroxide (NaOH)","sku":"CHEM-NaOH-001","category":"Chemicals","unit":"kg","current_stock":320,"reorder_point":100,"max_stock":600,"unit_price":95,"vendor_id":"V003","lead_days":3},
    {"id":"C005","name":"Acetonitrile HPLC Grade","sku":"CHEM-ACN-001","category":"Chemicals","unit":"L","current_stock":22,"reorder_point":60,"max_stock":200,"unit_price":850,"vendor_id":"V002","lead_days":7},
    {"id":"C006","name":"Methanol AR Grade","sku":"CHEM-METH-001","category":"Chemicals","unit":"L","current_stock":140,"reorder_point":120,"max_stock":400,"unit_price":320,"vendor_id":"V002","lead_days":5},
    {"id":"C007","name":"Potassium Phosphate","sku":"CHEM-KP-001","category":"Chemicals","unit":"kg","current_stock":55,"reorder_point":50,"max_stock":250,"unit_price":410,"vendor_id":"V003","lead_days":4},
    {"id":"C008","name":"Citric Acid Monohydrate","sku":"CHEM-CA-001","category":"Chemicals","unit":"kg","current_stock":600,"reorder_point":200,"max_stock":800,"unit_price":130,"vendor_id":"V001","lead_days":2},
    {"id":"C009","name":"Magnesium Stearate","sku":"CHEM-MgSt-001","category":"Chemicals","unit":"kg","current_stock":180,"reorder_point":100,"max_stock":500,"unit_price":260,"vendor_id":"V004","lead_days":6},
    {"id":"C010","name":"Titanium Dioxide","sku":"CHEM-TiO2-001","category":"Chemicals","unit":"kg","current_stock":8,"reorder_point":40,"max_stock":200,"unit_price":580,"vendor_id":"V004","lead_days":8},
    # Packaging
    {"id":"P001","name":"HDPE Bottles 250ml","sku":"PKG-HDPE-250","category":"Packaging","unit":"units","current_stock":12000,"reorder_point":5000,"max_stock":30000,"unit_price":8,"vendor_id":"V005","lead_days":7},
    {"id":"P002","name":"Blister Foil PVC 250µm","sku":"PKG-BLF-001","category":"Packaging","unit":"roll","current_stock":18,"reorder_point":30,"max_stock":100,"unit_price":4200,"vendor_id":"V006","lead_days":10},
    {"id":"P003","name":"Tamper-Evident Caps","sku":"PKG-TEC-001","category":"Packaging","unit":"units","current_stock":45000,"reorder_point":20000,"max_stock":100000,"unit_price":1.2,"vendor_id":"V005","lead_days":6},
    {"id":"P004","name":"Amber Glass Vials 10ml","sku":"PKG-AGV-10","category":"Packaging","unit":"units","current_stock":3200,"reorder_point":5000,"max_stock":20000,"unit_price":22,"vendor_id":"V007","lead_days":12},
    {"id":"P005","name":"Shrink Labels (Pharma)","sku":"PKG-SHL-001","category":"Packaging","unit":"roll","current_stock":8,"reorder_point":20,"max_stock":80,"unit_price":1800,"vendor_id":"V006","lead_days":8},
    {"id":"P006","name":"Cartonboard 400gsm","sku":"PKG-CB-400","category":"Packaging","unit":"sheet","current_stock":2200,"reorder_point":1000,"max_stock":8000,"unit_price":18,"vendor_id":"V008","lead_days":5},
    {"id":"P007","name":"Desiccant Sachets 1g","sku":"PKG-DES-001","category":"Packaging","unit":"units","current_stock":95000,"reorder_point":50000,"max_stock":200000,"unit_price":0.5,"vendor_id":"V005","lead_days":4},
    {"id":"P008","name":"Induction Seal Liner","sku":"PKG-ISL-001","category":"Packaging","unit":"units","current_stock":28000,"reorder_point":15000,"max_stock":80000,"unit_price":2.8,"vendor_id":"V005","lead_days":5},
    {"id":"P009","name":"Cold Form Foil (Alu-Alu)","sku":"PKG-CFF-001","category":"Packaging","unit":"kg","current_stock":380,"reorder_point":200,"max_stock":1000,"unit_price":890,"vendor_id":"V006","lead_days":14},
    {"id":"P010","name":"Insert Leaflets (A5 4-fold)","sku":"PKG-IL-001","category":"Packaging","unit":"units","current_stock":52000,"reorder_point":20000,"max_stock":150000,"unit_price":0.9,"vendor_id":"V008","lead_days":6},
    # Lab Supplies
    {"id":"L001","name":"Nitrile Gloves M (100pk)","sku":"LAB-NTG-M","category":"Lab Supplies","unit":"box","current_stock":42,"reorder_point":20,"max_stock":100,"unit_price":480,"vendor_id":"V009","lead_days":3},
    {"id":"L002","name":"HPLC Columns C18 150mm","sku":"LAB-HPLC-C18","category":"Lab Supplies","unit":"units","current_stock":4,"reorder_point":6,"max_stock":20,"unit_price":12500,"vendor_id":"V010","lead_days":14},
    {"id":"L003","name":"pH Buffer Solution 4.0","sku":"LAB-PHB-4","category":"Lab Supplies","unit":"L","current_stock":28,"reorder_point":15,"max_stock":60,"unit_price":350,"vendor_id":"V009","lead_days":3},
    {"id":"L004","name":"Micropipette Tips 1000µL","sku":"LAB-MPT-1000","category":"Lab Supplies","unit":"box","current_stock":85,"reorder_point":30,"max_stock":200,"unit_price":280,"vendor_id":"V009","lead_days":4},
    {"id":"L005","name":"Lab Coat (White, L)","sku":"LAB-LC-WL","category":"Lab Supplies","unit":"units","current_stock":12,"reorder_point":10,"max_stock":40,"unit_price":650,"vendor_id":"V011","lead_days":5},
    {"id":"L006","name":"Sterile Petri Dishes 90mm","sku":"LAB-SPD-90","category":"Lab Supplies","unit":"pack","current_stock":240,"reorder_point":100,"max_stock":600,"unit_price":95,"vendor_id":"V009","lead_days":3},
    {"id":"L007","name":"UV Spectrophotometer Cuvettes","sku":"LAB-UVC-001","category":"Lab Supplies","unit":"box","current_stock":16,"reorder_point":10,"max_stock":50,"unit_price":420,"vendor_id":"V010","lead_days":7},
    {"id":"L008","name":"Membrane Filters 0.22µm","sku":"LAB-MF-022","category":"Lab Supplies","unit":"pack","current_stock":38,"reorder_point":25,"max_stock":120,"unit_price":1100,"vendor_id":"V010","lead_days":10},
    {"id":"L009","name":"Analytical Balance Weights","sku":"LAB-ABW-001","category":"Lab Supplies","unit":"set","current_stock":5,"reorder_point":3,"max_stock":15,"unit_price":3800,"vendor_id":"V012","lead_days":21},
    {"id":"L010","name":"Microbiology Culture Media","sku":"LAB-MCM-001","category":"Lab Supplies","unit":"kg","current_stock":18,"reorder_point":10,"max_stock":50,"unit_price":2200,"vendor_id":"V010","lead_days":7},
]

# ──────────────────────────────────────── VENDORS ────────────────────────────
_VENDOR_SEED: list[dict] = [
    {"id":"V001","name":"Chemco Pharma Reagents","location":"Mumbai, MH","categories":["Chemicals"],"rating":4.8,"lead_time":3,"price_score":92,"delivery_rate":98,"certifications":["ISO 9001","GMP","FSSAI"],"contact_person":"Rajesh Mehta","phone":"+91 98765 43210","email":"rajesh@chemcopharma.in","total_orders":145,"on_time_delivery":98},
    {"id":"V002","name":"SolvChem Industries","location":"Pune, MH","categories":["Chemicals"],"rating":4.6,"lead_time":5,"price_score":88,"delivery_rate":94,"certifications":["ISO 9001","REACH"],"contact_person":"Priya Shah","phone":"+91 97654 32109","email":"priya@solvchem.com","total_orders":98,"on_time_delivery":94},
    {"id":"V003","name":"PharmaBase Raw Materials","location":"Ahmedabad, GJ","categories":["Chemicals"],"rating":4.9,"lead_time":4,"price_score":95,"delivery_rate":99,"certifications":["ISO 9001","GMP","WHO-GMP","CEP"],"contact_person":"Amit Patel","phone":"+91 96543 21098","email":"amit@pharmacbase.in","total_orders":212,"on_time_delivery":99},
    {"id":"V004","name":"SpeciChem Gujarat","location":"Vadodara, GJ","categories":["Chemicals"],"rating":4.4,"lead_time":6,"price_score":82,"delivery_rate":91,"certifications":["ISO 9001","BIS"],"contact_person":"Neha Desai","phone":"+91 95432 10987","email":"neha@specichem.in","total_orders":67,"on_time_delivery":91},
    {"id":"V005","name":"PharmaPackage Solutions","location":"Navi Mumbai, MH","categories":["Packaging"],"rating":4.7,"lead_time":5,"price_score":90,"delivery_rate":97,"certifications":["ISO 9001","ISO 15378","GMP"],"contact_person":"Sanjay Kulkarni","phone":"+91 94321 09876","email":"sanjay@pharmapkg.in","total_orders":178,"on_time_delivery":97},
    {"id":"V006","name":"FoilTech Packaging","location":"Daman","categories":["Packaging"],"rating":4.5,"lead_time":10,"price_score":86,"delivery_rate":93,"certifications":["ISO 9001","ISO 15378"],"contact_person":"Kavita Nair","phone":"+91 93210 98765","email":"kavita@foiltech.in","total_orders":89,"on_time_delivery":93},
    {"id":"V007","name":"VitroGlass India","location":"Delhi, DL","categories":["Packaging"],"rating":4.3,"lead_time":12,"price_score":80,"delivery_rate":89,"certifications":["ISO 9001","BIS","USP Type I"],"contact_person":"Vikram Singh","phone":"+91 92109 87654","email":"vikram@vitroglass.in","total_orders":54,"on_time_delivery":89},
    {"id":"V008","name":"PrintPack Commercial","location":"Thane, MH","categories":["Packaging"],"rating":4.6,"lead_time":5,"price_score":89,"delivery_rate":96,"certifications":["ISO 9001","FSC"],"contact_person":"Meenal Joshi","phone":"+91 91098 76543","email":"meenal@printpack.com","total_orders":134,"on_time_delivery":96},
    {"id":"V009","name":"LabEquip Direct","location":"Bangalore, KA","categories":["Lab Supplies"],"rating":4.8,"lead_time":3,"price_score":93,"delivery_rate":98,"certifications":["ISO 9001","CE Mark"],"contact_person":"Anand Kumar","phone":"+91 90987 65432","email":"anand@labequip.in","total_orders":201,"on_time_delivery":98},
    {"id":"V010","name":"Analytical Sciences Pvt","location":"Hyderabad, TS","categories":["Lab Supplies"],"rating":4.9,"lead_time":8,"price_score":91,"delivery_rate":97,"certifications":["ISO 17025","NABL","cGMP"],"contact_person":"Sudha Reddy","phone":"+91 89876 54321","email":"sudha@anasci.in","total_orders":156,"on_time_delivery":97},
    {"id":"V011","name":"SafetyFirst India","location":"Chennai, TN","categories":["Lab Supplies"],"rating":4.2,"lead_time":5,"price_score":85,"delivery_rate":92,"certifications":["ISO 9001","OEKO-TEX"],"contact_person":"Raman Iyer","phone":"+91 88765 43210","email":"raman@safetyfirst.in","total_orders":43,"on_time_delivery":92},
    {"id":"V012","name":"Precision Instruments Co","location":"Mumbai, MH","categories":["Lab Supplies"],"rating":4.7,"lead_time":14,"price_score":87,"delivery_rate":95,"certifications":["ISO 9001","NABL","OIML"],"contact_person":"Deepak Bose","phone":"+91 87654 32109","email":"deepak@precisioninst.in","total_orders":31,"on_time_delivery":95},
]

# ──────────────────────────────────────── SEEDED ORDERS ──────────────────────
def _seeded_orders() -> list[PurchaseOrder]:
    now = datetime.utcnow()
    return [
        PurchaseOrder(
            id="PO-2026-0041", created_at=now - timedelta(minutes=12),
            vendor_id="V002", status=POStatus.PENDING,
            items=[
                POLineItem(item_id="C002", name="Ethanol 99.9%",          qty=200, unit="L",   unit_price=180),
                POLineItem(item_id="C005", name="Acetonitrile HPLC Grade", qty=60,  unit="L",   unit_price=850),
            ],
            total_amount=87000, agent_generated=True, priority=POPriority.HIGH,
            notes="Auto-generated: Critical stock levels for Ethanol and Acetonitrile",
            delivery_date=now + timedelta(days=7),
        ),
        PurchaseOrder(
            id="PO-2026-0040", created_at=now - timedelta(hours=3),
            vendor_id="V001", status=POStatus.CONFIRMED,
            items=[POLineItem(item_id="C003", name="Hydrochloric Acid (HCl)", qty=150, unit="L", unit_price=220)],
            total_amount=33000, agent_generated=True, priority=POPriority.CRITICAL,
            notes="Auto-generated: Stock below 30% threshold. Express procurement triggered.",
            tx_hash="XE7K2A3M9FQPT8RLNVBD5CZYW1HGSO6JU4I0", block_num=47892341,
            delivery_date=now + timedelta(days=4),
        ),
        PurchaseOrder(
            id="PO-2026-0039", created_at=now - timedelta(hours=8),
            vendor_id="V006", status=POStatus.APPROVED,
            items=[
                POLineItem(item_id="P002", name="Blister Foil PVC 250µm", qty=40, unit="roll", unit_price=4200),
                POLineItem(item_id="P005", name="Shrink Labels (Pharma)",  qty=30, unit="roll", unit_price=1800),
            ],
            total_amount=222000, agent_generated=True, priority=POPriority.HIGH,
            notes="Auto-generated: Packaging below reorder point for Q2 production run.",
            delivery_date=now + timedelta(days=14),
        ),
        PurchaseOrder(
            id="PO-2026-0038", created_at=now - timedelta(days=1),
            vendor_id="V010", status=POStatus.CONFIRMED,
            items=[
                POLineItem(item_id="L002", name="HPLC Columns C18 150mm", qty=8,  unit="units", unit_price=12500),
                POLineItem(item_id="L008", name="Membrane Filters 0.22µm", qty=40, unit="pack",  unit_price=1100),
            ],
            total_amount=144000, agent_generated=False, priority=POPriority.MEDIUM,
            notes="Manual PO for Q2 analytical lab refurbishment.",
            tx_hash="TM4R8VNPBQ2ZFKDJS7OGLEY5XHCAW39I1U6", block_num=47890128,
            delivery_date=now + timedelta(days=18),
        ),
        PurchaseOrder(
            id="PO-2026-0037", created_at=now - timedelta(hours=36),
            vendor_id="V005", status=POStatus.DELIVERED,
            items=[
                POLineItem(item_id="P001", name="HDPE Bottles 250ml",   qty=15000, unit="units", unit_price=8),
                POLineItem(item_id="P003", name="Tamper-Evident Caps",  qty=15000, unit="units", unit_price=1.2),
            ],
            total_amount=138000, agent_generated=True, priority=POPriority.NORMAL,
            notes="Auto-generated: Routine restocking for primary packaging.",
            tx_hash="KP6I1XNMV0ZTRCJAQ8FHDWBEY42ULS573GO", block_num=47888012,
            delivery_date=now - timedelta(hours=2),
        ),
    ]


# ──────────────────────────────────────── BLOCKCHAIN TXS ─────────────────────
def _seeded_txs() -> list[dict]:
    now = datetime.utcnow()
    return [
        {"id":"XE7K2A3M9FQ","po_id":"PO-2026-0040","vendor":"Chemco Pharma Reagents","amount":33000,"status":"confirmed","block":47892341,"timestamp":(now - timedelta(hours=3)).isoformat(),"hash":"XE7K2A3M9FQPT8RLNVBD5CZYW1HGSO6JU4I0"},
        {"id":"TM4R8VNPBQ2","po_id":"PO-2026-0038","vendor":"Analytical Sciences Pvt","amount":144000,"status":"confirmed","block":47890128,"timestamp":(now - timedelta(days=1)).isoformat(),"hash":"TM4R8VNPBQ2ZFKDJS7OGLEY5XHCAW39I1U6"},
        {"id":"KP6I1XNMV0Z","po_id":"PO-2026-0037","vendor":"PharmaPackage Solutions","amount":138000,"status":"confirmed","block":47888012,"timestamp":(now - timedelta(hours=36)).isoformat(),"hash":"KP6I1XNMV0ZTRCJAQ8FHDWBEY42ULS573GO"},
    ]


# ──────────────────────────────────────── IN-MEMORY STORE ────────────────────
class DataStore:
    """Single source of truth shared across all API routers and the agent engine."""

    def __init__(self) -> None:
        self.inventory: list[InventoryItem] = [InventoryItem(**d) for d in _INVENTORY_SEED]
        self.vendors:   list[Vendor]         = [Vendor(**d)        for d in _VENDOR_SEED]
        self.orders:    list[PurchaseOrder]  = _seeded_orders()
        self.transactions: list[dict]        = _seeded_txs()

        # Agent runtime state
        self.agent_running:   bool  = True
        self.scan_count:      int   = 0
        self.po_created:      int   = 0
        self.alert_count:     int   = 0
        self.total_amount:    float = 0.0
        self.last_scan:       str   = "Never"

        # Agent config (mutable at runtime)
        self.scan_interval_secs:    int   = 30
        self.auto_approve_threshold: float = 50_000
        self.vendor_algo:           str   = "score"
        self.safety_factor:         float = 1.2

        # Next PO sequence number
        self._po_seq: int = 42

    # ── helpers ──────────────────────────────────────────────────────────────
    def next_po_id(self) -> str:
        pid = f"PO-2026-{self._po_seq:04d}"
        self._po_seq += 1
        return pid

    def get_item(self, item_id: str) -> InventoryItem | None:
        return next((i for i in self.inventory if i.id == item_id), None)

    def get_vendor(self, vendor_id: str) -> Vendor | None:
        return next((v for v in self.vendors if v.id == vendor_id), None)

    def get_order(self, po_id: str) -> PurchaseOrder | None:
        return next((o for o in self.orders if o.id == po_id), None)

    def vendors_for_category(self, category: str) -> list[Vendor]:
        return [v for v in self.vendors if category in v.categories]


# Singleton instance — imported everywhere
store = DataStore()
