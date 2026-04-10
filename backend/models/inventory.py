# backend/models/inventory.py
from __future__ import annotations
from enum import Enum
from pydantic import BaseModel, computed_field


class StockStatus(str, Enum):
    CRITICAL  = "critical"
    LOW       = "low"
    NORMAL    = "normal"
    OVERSTOCK = "overstock"


class InventoryItem(BaseModel):
    id:           str
    name:         str
    sku:          str
    category:     str           # "Chemicals" | "Packaging" | "Lab Supplies"
    unit:         str
    current_stock: float
    reorder_point: float
    max_stock:    float
    unit_price:   float         # INR per unit
    vendor_id:    str
    lead_days:    int

    @computed_field
    @property
    def status(self) -> StockStatus:
        if self.current_stock < self.reorder_point * 0.30:
            return StockStatus.CRITICAL
        if self.current_stock <= self.reorder_point:
            return StockStatus.LOW
        if self.current_stock > self.max_stock * 0.90:
            return StockStatus.OVERSTOCK
        return StockStatus.NORMAL

    @computed_field
    @property
    def total_value(self) -> float:
        return round(self.current_stock * self.unit_price, 2)

    @computed_field
    @property
    def stock_pct(self) -> float:
        """Percentage of max stock currently held."""
        return round(min(100.0, (self.current_stock / self.max_stock) * 100), 1)
