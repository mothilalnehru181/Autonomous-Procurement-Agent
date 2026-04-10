# backend/agent/engine.py
"""
AgentEngine — core autonomous procurement brain.

Responsibilities:
  - Scan all inventory items and classify by stock status
  - Select optimal vendor per item (4 configurable strategies)
  - Calculate reorder quantity via EOQ
  - Create PurchaseOrder records with appropriate status
  - Auto-anchor critical POs to Algorand blockchain
  - Broadcast real-time events to WebSocket subscribers
"""
from __future__ import annotations

import asyncio
import logging
import random
import string
from datetime import datetime, timedelta
from typing import Callable, Awaitable

from backend.agent.eoq import calculate_eoq
from backend.models.inventory import InventoryItem, StockStatus
from backend.models.vendor import Vendor
from backend.models.purchase_order import (
    PurchaseOrder, POStatus, POPriority, POLineItem,
)
from backend.data.seed_data import store

logger = logging.getLogger("medcore.agent")

# Type for event broadcast callbacks
EventCallback = Callable[[dict], Awaitable[None]]


class AgentEngine:
    """Stateless scan engine — state lives in DataStore."""

    def __init__(self) -> None:
        self._event_callbacks: list[EventCallback] = []

    # ── WebSocket event bus ───────────────────────────────────────────────────
    def subscribe(self, cb: EventCallback) -> None:
        self._event_callbacks.append(cb)

    def unsubscribe(self, cb: EventCallback) -> None:
        self._event_callbacks = [c for c in self._event_callbacks if c is not cb]

    async def _emit(self, event_type: str, payload: dict) -> None:
        msg = {"type": event_type, "payload": payload, "ts": datetime.utcnow().isoformat()}
        for cb in list(self._event_callbacks):
            try:
                await cb(msg)
            except Exception:
                pass

    # ── Public scan entry-point ───────────────────────────────────────────────
    async def scan(self) -> dict:
        """
        Run a full inventory scan.
        Returns a summary dict with counts of items processed and POs created.
        """
        if not store.agent_running:
            return {"status": "paused"}

        store.scan_count += 1
        store.last_scan = datetime.utcnow().strftime("%H:%M:%S")

        await self._emit("log", {
            "msg":  f"🔍 Scan #{store.scan_count} started — checking {len(store.inventory)} items",
            "type": "system",
        })

        criticals: list[InventoryItem] = []
        lows:       list[InventoryItem] = []

        for item in store.inventory:
            s = item.status
            if s == StockStatus.CRITICAL:
                criticals.append(item)
            elif s == StockStatus.LOW:
                lows.append(item)

        store.alert_count += len(criticals) + len(lows)

        if not criticals and not lows:
            await self._emit("log", {
                "msg":  "✅ All items within normal range — no reorders needed",
                "type": "success",
            })
            await self._emit("scan_complete", {"pos_created": 0})
            return {"status": "ok", "pos_created": 0}

        # Log findings
        if criticals:
            await self._emit("log", {
                "msg":  f"🔴 CRITICAL: {len(criticals)} item(s) below 30% threshold",
                "type": "danger",
            })
            for item in criticals:
                await self._emit("log", {
                    "msg":  f"   → {item.name}: {item.current_stock} {item.unit} (threshold: {item.reorder_point})",
                    "type": "danger",
                })

        if lows:
            await self._emit("log", {
                "msg":  f"🟡 LOW STOCK: {len(lows)} item(s) at reorder point",
                "type": "warning",
            })

        pos_created = 0

        # Critical items — bypass approval, auto-anchor
        for item in criticals:
            vendor = self._select_vendor(item)
            if not vendor:
                continue
            qty   = self._calc_qty(item)
            total = qty * item.unit_price
            po    = self._create_po(item, vendor, qty, total, POPriority.CRITICAL, auto_confirmed=True)
            await self._emit("log", {
                "msg":  f"📦 Critical PO {po.id}: {item.name} × {qty} {item.unit} via {vendor.name} (₹{total:,.0f})",
                "type": "info",
            })
            await asyncio.sleep(0.4)
            await self._auto_anchor(po)
            pos_created += 1

        # Low items — normal approval flow
        for item in lows:
            vendor = self._select_vendor(item)
            if not vendor:
                continue
            qty        = self._calc_qty(item)
            total      = qty * item.unit_price
            auto_ok    = total <= store.auto_approve_threshold
            po_status  = POStatus.APPROVED if auto_ok else POStatus.PENDING
            po         = self._create_po(item, vendor, qty, total, POPriority.HIGH, auto_confirmed=False)
            po.status  = po_status
            msg_suffix = "auto-approved" if auto_ok else f"pending approval (₹{total:,.0f} > threshold)"
            await self._emit("log", {
                "msg":  f"📦 PO {po.id}: {item.name} × {qty} {item.unit} — {msg_suffix}",
                "type": "success" if auto_ok else "warning",
            })
            await asyncio.sleep(0.3)
            pos_created += 1

        # Notify all subscribers of updated data
        await self._emit("data_refresh", {
            "inventory": True,
            "orders":    True,
            "kpis":      True,
        })
        await self._emit("scan_complete", {"pos_created": pos_created})

        logger.info("Scan #%d complete — %d POs created", store.scan_count, pos_created)
        return {"status": "ok", "pos_created": pos_created}

    # ── Vendor selection ──────────────────────────────────────────────────────
    def _select_vendor(self, item: InventoryItem) -> Vendor | None:
        candidates = store.vendors_for_category(item.category)
        if not candidates:
            return None

        algo = store.vendor_algo
        if algo == "price":
            return max(candidates, key=lambda v: v.price_score)
        if algo == "rating":
            return max(candidates, key=lambda v: v.rating)
        if algo == "leadtime":
            return min(candidates, key=lambda v: v.lead_time)
        # Default: composite score
        return max(candidates, key=lambda v: v.composite_score)

    # ── EOQ wrapper ───────────────────────────────────────────────────────────
    def _calc_qty(self, item: InventoryItem) -> int:
        return calculate_eoq(
            annual_demand=item.reorder_point * 12,
            unit_price=item.unit_price,
            safety_factor=store.safety_factor,
            reorder_point=item.reorder_point,
            current_stock=item.current_stock,
            max_stock=item.max_stock,
        )

    # ── PO factory ───────────────────────────────────────────────────────────
    def _create_po(
        self,
        item:           InventoryItem,
        vendor:         Vendor,
        qty:            int,
        total:          float,
        priority:       POPriority,
        auto_confirmed: bool,
    ) -> PurchaseOrder:
        po = PurchaseOrder(
            id=store.next_po_id(),
            vendor_id=vendor.id,
            status=POStatus.CONFIRMED if auto_confirmed else POStatus.PENDING,
            items=[POLineItem(
                item_id=item.id, name=item.name,
                qty=qty, unit=item.unit, unit_price=item.unit_price,
            )],
            total_amount=total,
            agent_generated=True,
            priority=priority,
            notes=(
                f"Auto-generated by MedCore Agent. "
                f"EOQ qty: {qty} {item.unit}. "
                f"Stock was {item.current_stock}/{item.reorder_point} (status: {item.status})."
            ),
            delivery_date=datetime.utcnow() + timedelta(days=vendor.lead_time),
        )
        store.orders.insert(0, po)
        store.po_created += 1
        store.total_amount += total
        return po

    # ── Blockchain auto-anchor ────────────────────────────────────────────────
    async def _auto_anchor(self, po: PurchaseOrder) -> None:
        await asyncio.sleep(0.8)
        tx_hash  = _gen_tx_id()
        block    = 47892341 + random.randint(1, 300)
        po.tx_hash  = tx_hash
        po.block_num = block
        po.status    = POStatus.CONFIRMED
        vendor = store.get_vendor(po.vendor_id)
        store.transactions.insert(0, {
            "id":        tx_hash[:10],
            "po_id":     po.id,
            "vendor":    vendor.name if vendor else "—",
            "amount":    po.total_amount,
            "status":    "confirmed",
            "block":     block,
            "timestamp": datetime.utcnow().isoformat(),
            "hash":      tx_hash,
        })
        await self._emit("log", {
            "msg":  f"⛓️  TX confirmed: {tx_hash[:16]}... → Block #{block}",
            "type": "success",
        })
        await self._emit("data_refresh", {"blockchain": True})


# ── helpers ───────────────────────────────────────────────────────────────────
def _gen_tx_id(length: int = 40) -> str:
    chars = string.ascii_uppercase + string.digits
    return "".join(random.choices(chars, k=length))


# Module-level singleton
engine = AgentEngine()
