# backend/models/vendor.py
from __future__ import annotations
from pydantic import BaseModel, computed_field


class Vendor(BaseModel):
    id:               str
    name:             str
    location:         str
    categories:       list[str]
    rating:           float           # 0–5
    lead_time:        int             # days
    price_score:      int             # 0–100
    delivery_rate:    int             # % on-time
    certifications:   list[str]
    contact_person:   str
    phone:            str
    email:            str
    total_orders:     int
    on_time_delivery: int             # %

    @computed_field
    @property
    def composite_score(self) -> float:
        """Weighted composite score used by the agent's vendor selection."""
        lead_score = max(0.0, (1 - self.lead_time / 21) * 100)
        return round(
            self.price_score      * 0.50
            + self.rating * 20    * 0.30
            + lead_score          * 0.20,
            2,
        )
