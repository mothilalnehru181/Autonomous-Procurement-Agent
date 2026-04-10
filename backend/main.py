# backend/main.py
"""
MedCore India — Autonomous Procurement Agent
FastAPI application entry‑point.

Start with:
    cd c:/Playground/autonomous-procurement-agent
    uvicorn backend.main:app --reload --port 8000
"""
from __future__ import annotations

import asyncio
import json
import logging
import random
import string
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from backend.agent.engine import engine
from backend.blockchain.algorand import algorand
from backend.data.seed_data import store
from backend.models.inventory import InventoryItem
from backend.models.purchase_order import (
    POCreateRequest, POPriority, POLineItem, POStatus, PurchaseOrder,
)
from backend.models.vendor import Vendor

logging.basicConfig(level=logging.INFO, format="%(levelname)s | %(name)s | %(message)s")
logger = logging.getLogger("medcore")

# ─────────────────────────────────────────────────────────────────────────────
# App setup
# ─────────────────────────────────────────────────────────────────────────────
app = FastAPI(title="MedCore Procurement Agent API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve static assets (js/, styles/, assets/)
_STATIC_ROOT = Path(__file__).parent.parent
app.mount("/js",     StaticFiles(directory=str(_STATIC_ROOT / "js")),     name="js")
app.mount("/styles", StaticFiles(directory=str(_STATIC_ROOT / "styles")), name="styles")

@app.get("/", include_in_schema=False)
async def serve_index():
    return FileResponse(str(_STATIC_ROOT / "index.html"))


# ─────────────────────────────────────────────────────────────────────────────
# WebSocket connection manager
# ─────────────────────────────────────────────────────────────────────────────
class ConnectionManager:
    def __init__(self) -> None:
        self._clients: list[WebSocket] = []

    async def connect(self, ws: WebSocket) -> None:
        await ws.accept()
        self._clients.append(ws)
        logger.info("WS client connected (%d total)", len(self._clients))

    def disconnect(self, ws: WebSocket) -> None:
        self._clients = [c for c in self._clients if c is not ws]

    async def broadcast(self, msg: dict) -> None:
        data = json.dumps(msg, default=str)
        dead: list[WebSocket] = []
        for ws in list(self._clients):
            try:
                await ws.send_text(data)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(ws)


manager = ConnectionManager()


async def _broadcast_event(event: dict) -> None:
    await manager.broadcast(event)


engine.subscribe(_broadcast_event)


@app.websocket("/ws/events")
async def ws_events(ws: WebSocket):
    await manager.connect(ws)
    try:
        while True:
            await ws.receive_text()   # keep alive ping/pong
    except WebSocketDisconnect:
        manager.disconnect(ws)
        engine.unsubscribe(_broadcast_event)


# ─────────────────────────────────────────────────────────────────────────────
# APScheduler — background agent loop
# ─────────────────────────────────────────────────────────────────────────────
from apscheduler.schedulers.asyncio import AsyncIOScheduler

scheduler = AsyncIOScheduler()


async def _scheduled_scan():
    if store.agent_running:
        await engine.scan()


@app.on_event("startup")
async def startup():
    scheduler.add_job(
        _scheduled_scan,
        trigger="interval",
        seconds=store.scan_interval_secs,
        id="agent_scan",
        replace_existing=True,
    )
    scheduler.start()
    logger.info("MedCore Agent scheduler started — interval: %ds", store.scan_interval_secs)


@app.on_event("shutdown")
async def shutdown():
    scheduler.shutdown(wait=False)


# ─────────────────────────────────────────────────────────────────────────────
# ── INVENTORY ROUTES ─────────────────────────────────────────────────────────
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/api/inventory", response_model=list[dict])
async def list_inventory(category: str = "", status: str = ""):
    items = store.inventory
    if category:
        items = [i for i in items if i.category.lower() == category.lower()]
    if status:
        items = [i for i in items if i.status.value.lower() == status.lower()]
    return [_item_dict(i) for i in items]


@app.get("/api/inventory/{item_id}", response_model=dict)
async def get_inventory_item(item_id: str):
    item = store.get_item(item_id)
    if not item:
        raise HTTPException(404, "Item not found")
    return _item_dict(item)


class StockAdjustRequest(BaseModel):
    new_qty:  float
    reason:   str = "Manual Adjustment"


@app.patch("/api/inventory/{item_id}", response_model=dict)
async def adjust_stock(item_id: str, body: StockAdjustRequest):
    item = store.get_item(item_id)
    if not item:
        raise HTTPException(404, "Item not found")
    old_qty = item.current_stock
    # Pydantic models are immutable → rebuild with updated field
    idx = store.inventory.index(item)
    store.inventory[idx] = item.model_copy(update={"current_stock": body.new_qty})

    await manager.broadcast({
        "type": "log",
        "payload": {
            "msg":  f"📦 Stock adjusted: {item.name} {old_qty} → {body.new_qty} {item.unit} ({body.reason})",
            "type": "info",
        },
        "ts": datetime.utcnow().isoformat(),
    })
    await manager.broadcast({"type": "data_refresh", "payload": {"inventory": True, "kpis": True}, "ts": datetime.utcnow().isoformat()})
    return _item_dict(store.inventory[idx])


def _item_dict(item: InventoryItem) -> dict:
    d = item.model_dump()
    d["status"]       = item.status.value
    d["total_value"]  = item.total_value
    d["stock_pct"]    = item.stock_pct
    return d


# ─────────────────────────────────────────────────────────────────────────────
# ── VENDOR ROUTES ─────────────────────────────────────────────────────────────
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/api/vendors", response_model=list[dict])
async def list_vendors(q: str = ""):
    vendors = store.vendors
    if q:
        q_low = q.lower()
        vendors = [v for v in vendors if q_low in v.name.lower() or q_low in v.location.lower()
                   or any(q_low in c.lower() for c in v.categories)]
    return [_vendor_dict(v) for v in vendors]


@app.get("/api/vendors/{vendor_id}", response_model=dict)
async def get_vendor(vendor_id: str):
    v = store.get_vendor(vendor_id)
    if not v:
        raise HTTPException(404, "Vendor not found")
    return _vendor_dict(v)


def _vendor_dict(v: Vendor) -> dict:
    d = v.model_dump()
    d["composite_score"] = v.composite_score
    return d


# ─────────────────────────────────────────────────────────────────────────────
# ── PURCHASE ORDER ROUTES ────────────────────────────────────────────────────
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/api/orders", response_model=list[dict])
async def list_orders(status: str = ""):
    orders = store.orders
    if status:
        orders = [o for o in orders if o.status.value.lower() == status.lower()]
    return [_order_dict(o) for o in orders]


@app.get("/api/orders/{po_id}", response_model=dict)
async def get_order(po_id: str):
    o = store.get_order(po_id)
    if not o:
        raise HTTPException(404, "Order not found")
    return _order_dict(o)


@app.post("/api/orders", response_model=dict, status_code=201)
async def create_order(body: POCreateRequest):
    item   = store.get_item(body.item_id)
    vendor = store.get_vendor(body.vendor_id)
    if not item:
        raise HTTPException(404, "Inventory item not found")
    if not vendor:
        raise HTTPException(404, "Vendor not found")

    po = PurchaseOrder(
        id=store.next_po_id(),
        vendor_id=body.vendor_id,
        status=POStatus.PENDING,
        items=[POLineItem(
            item_id=item.id, name=item.name,
            qty=body.qty, unit=item.unit, unit_price=body.unit_price,
        )],
        total_amount=round(body.qty * body.unit_price, 2),
        agent_generated=False,
        priority=body.priority,
        notes=body.notes,
        delivery_date=datetime.utcnow() + timedelta(days=vendor.lead_time),
    )
    store.orders.insert(0, po)

    await manager.broadcast({
        "type": "log",
        "payload": {"msg": f"📄 Manual PO created: {po.id} — {item.name} ×{body.qty}", "type": "info"},
        "ts": datetime.utcnow().isoformat(),
    })
    await manager.broadcast({"type": "data_refresh", "payload": {"orders": True, "kpis": True}, "ts": datetime.utcnow().isoformat()})
    return _order_dict(po)


@app.patch("/api/orders/{po_id}/approve", response_model=dict)
async def approve_order(po_id: str):
    o = store.get_order(po_id)
    if not o:
        raise HTTPException(404, "Order not found")
    if o.status != POStatus.PENDING:
        raise HTTPException(400, f"Order is not pending — current status: {o.status.value}")
    o.status = POStatus.APPROVED
    await manager.broadcast({
        "type": "log",
        "payload": {"msg": f"✅ PO {po_id} approved by procurement manager", "type": "success"},
        "ts": datetime.utcnow().isoformat(),
    })
    await manager.broadcast({"type": "data_refresh", "payload": {"orders": True, "kpis": True}, "ts": datetime.utcnow().isoformat()})
    return _order_dict(o)


def _order_dict(o: PurchaseOrder) -> dict:
    d = o.model_dump()
    d["status"]   = o.status.value
    d["priority"] = o.priority.value
    d["items"]    = [
        {**li.model_dump(), "line_total": li.line_total}
        for li in o.items
    ]
    return d


# ─────────────────────────────────────────────────────────────────────────────
# ── BLOCKCHAIN ROUTES ────────────────────────────────────────────────────────
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/api/blockchain/wallet")
async def wallet_info():
    return {
        "connected": algorand.connected,
        "address":   algorand.address,
        "balance":   algorand.balance,
        "mode":      algorand.mode,
        "network":   "Algorand Testnet",
    }


@app.post("/api/blockchain/anchor/{po_id}", response_model=dict)
async def anchor_po(po_id: str):
    o = store.get_order(po_id)
    if not o:
        raise HTTPException(404, "Order not found")
    if o.tx_hash:
        raise HTTPException(400, "Order already anchored")

    vendor = store.get_vendor(o.vendor_id)
    result = await algorand.anchor_purchase_order(
        po_id=po_id,
        po_data={
            "vendor":   vendor.name if vendor else "—",
            "amount":   o.total_amount,
            "priority": o.priority.value,
        },
    )
    o.tx_hash   = result["tx_hash"]
    o.block_num = result["block_num"]
    o.status    = POStatus.CONFIRMED

    store.transactions.insert(0, {
        "id":        result["tx_hash"][:10],
        "po_id":     po_id,
        "vendor":    vendor.name if vendor else "—",
        "amount":    o.total_amount,
        "status":    "confirmed",
        "block":     result["block_num"],
        "timestamp": result["timestamp"],
        "hash":      result["tx_hash"],
    })

    await manager.broadcast({
        "type": "log",
        "payload": {"msg": f"⛓️  PO {po_id} anchored → TX {result['tx_hash'][:16]}... Block #{result['block_num']}", "type": "success"},
        "ts": datetime.utcnow().isoformat(),
    })
    await manager.broadcast({"type": "data_refresh", "payload": {"orders": True, "blockchain": True, "kpis": True}, "ts": datetime.utcnow().isoformat()})
    return {**_order_dict(o), "tx_result": result}


@app.get("/api/blockchain/transactions", response_model=list[dict])
async def list_transactions():
    return store.transactions


@app.get("/api/blockchain/stats")
async def blockchain_stats():
    confirmed = sum(1 for t in store.transactions if t["status"] == "confirmed")
    anchored  = sum(1 for o in store.orders if o.tx_hash)
    pending   = sum(1 for o in store.orders if o.status == POStatus.APPROVED and not o.tx_hash)
    total_val = sum(t["amount"] for t in store.transactions)
    return {
        "anchored":  anchored,
        "confirmed": confirmed,
        "pending":   pending,
        "total_value": total_val,
        "wallet":    algorand.address,
        "balance":   algorand.balance,
        "mode":      algorand.mode,
    }


# ─────────────────────────────────────────────────────────────────────────────
# ── AGENT ROUTES ─────────────────────────────────────────────────────────────
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/api/agent/status")
async def agent_status():
    pending = sum(1 for o in store.orders if o.status == POStatus.PENDING)
    return {
        "running":           store.agent_running,
        "scan_count":        store.scan_count,
        "po_created":        store.po_created,
        "alert_count":       store.alert_count,
        "total_amount":      store.total_amount,
        "last_scan":         store.last_scan,
        "scan_interval":     store.scan_interval_secs,
        "auto_threshold":    store.auto_approve_threshold,
        "vendor_algo":       store.vendor_algo,
        "safety_factor":     store.safety_factor,
        "items_monitored":   len(store.inventory),
        "pending_approvals": pending,
    }


@app.post("/api/agent/scan")
async def trigger_scan():
    asyncio.create_task(engine.scan())
    return {"status": "scan_triggered"}


class AgentConfigRequest(BaseModel):
    scan_interval_secs:     int   | None = None
    auto_approve_threshold: float | None = None
    vendor_algo:            str   | None = None
    safety_factor:          float | None = None
    running:                bool  | None = None


@app.patch("/api/agent/config")
async def update_agent_config(body: AgentConfigRequest):
    if body.scan_interval_secs is not None:
        store.scan_interval_secs = body.scan_interval_secs
        # Reschedule the job
        scheduler.reschedule_job("agent_scan", trigger="interval", seconds=body.scan_interval_secs)

    if body.auto_approve_threshold is not None:
        store.auto_approve_threshold = body.auto_approve_threshold

    if body.vendor_algo is not None:
        store.vendor_algo = body.vendor_algo

    if body.safety_factor is not None:
        store.safety_factor = body.safety_factor

    if body.running is not None:
        store.agent_running = body.running
        verb = "resumed" if body.running else "paused"
        await manager.broadcast({
            "type": "log",
            "payload": {"msg": f"{'▶️' if body.running else '⏸️'}  Agent {verb}", "type": "success" if body.running else "warning"},
            "ts": datetime.utcnow().isoformat(),
        })
        await manager.broadcast({"type": "agent_state", "payload": {"running": body.running}, "ts": datetime.utcnow().isoformat()})

    return await agent_status()


# ─────────────────────────────────────────────────────────────────────────────
# ── KPI SUMMARY ───────────────────────────────────────────────────────────────
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/api/kpis")
async def get_kpis():
    from backend.models.inventory import StockStatus

    now        = datetime.utcnow()
    criticals  = [i for i in store.inventory if i.status == StockStatus.CRITICAL]
    lows       = [i for i in store.inventory if i.status == StockStatus.LOW]
    this_month = [
        o for o in store.orders
        if o.created_at.month == now.month and o.created_at.year == now.year
    ]
    auto_pos   = sum(1 for o in this_month if o.agent_generated)
    pending    = sum(1 for o in store.orders if o.status == POStatus.PENDING)
    confirmed  = sum(1 for t in store.transactions if t["status"] == "confirmed")
    savings    = round(auto_pos * 14_200 + (0 if lows else 85_000), 2)

    return {
        "savings":          savings,
        "auto_pos":         auto_pos,
        "pending_approvals":pending,
        "stockout_risks":   len(criticals) + len(lows),
        "critical_count":   len(criticals),
        "low_count":        len(lows),
        "active_vendors":   len(store.vendors),
        "on_chain":         confirmed,
        "time_saved_pct":   96,
    }
