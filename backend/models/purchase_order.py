# backend/models/purchase_order.py
from __future__ import annotations
from datetime import datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field
import uuid


class POStatus(str, Enum):
    DRAFT      = "Draft"
    PENDING    = "Pending Approval"
    APPROVED   = "Approved"
    CONFIRMED  = "Blockchain Confirmed"
    DELIVERED  = "Delivered"
    CANCELLED  = "Cancelled"


class POPriority(str, Enum):
    NORMAL   = "Normal"
    MEDIUM   = "Medium"
    HIGH     = "High"
    CRITICAL = "Critical"


class POLineItem(BaseModel):
    item_id:    str
    name:       str
    qty:        float
    unit:       str
    unit_price: float

    @property
    def line_total(self) -> float:
        return round(self.qty * self.unit_price, 2)


class PurchaseOrder(BaseModel):
    id:              str
    created_at:      datetime = Field(default_factory=datetime.utcnow)
    vendor_id:       str
    status:          POStatus = POStatus.PENDING
    items:           list[POLineItem]
    total_amount:    float
    agent_generated: bool = False
    priority:        POPriority = POPriority.NORMAL
    notes:           str = ""
    tx_hash:         Optional[str] = None
    block_num:       Optional[int] = None
    delivery_date:   Optional[datetime] = None


class POCreateRequest(BaseModel):
    """Payload for POST /api/orders"""
    vendor_id:   str
    item_id:     str
    qty:         float
    unit_price:  float
    priority:    POPriority = POPriority.NORMAL
    notes:       str = ""
