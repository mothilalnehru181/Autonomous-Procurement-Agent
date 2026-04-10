# backend/agent/eoq.py
"""
Economic Order Quantity (Wilson formula) with safety-stock adjustment.

    EOQ = sqrt(2 * D * S / H)

where:
    D = annual demand (units/year)
    S = ordering cost per order (₹)
    H = holding cost per unit per year (₹)  → unit_price * holding_pct

The safety stock is added on top:
    safety_stock = reorder_point * (safety_factor - 1)

Final order qty is capped at (max_stock - current_stock).
"""
from __future__ import annotations
import math


def calculate_eoq(
    *,
    annual_demand:    float,
    ordering_cost:    float = 5_000,    # ₹5,000 fixed cost per order
    unit_price:       float,
    holding_pct:      float = 0.20,     # 20% of unit price per year
    safety_factor:    float = 1.2,
    reorder_point:    float,
    current_stock:    float,
    max_stock:        float,
) -> int:
    """Return the recommended order quantity (always a positive integer)."""

    holding_cost = unit_price * holding_pct
    if holding_cost <= 0:
        holding_cost = 1.0  # guard division by zero

    raw_eoq      = math.sqrt((2 * annual_demand * ordering_cost) / holding_cost)
    safety_stock = reorder_point * (safety_factor - 1.0)
    qty          = math.ceil(raw_eoq + safety_stock)

    # Never order more than what fits in the warehouse
    available_capacity = max_stock - current_stock
    return max(1, min(qty, int(available_capacity)))
