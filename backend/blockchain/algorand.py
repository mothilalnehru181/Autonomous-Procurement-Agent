# backend/blockchain/algorand.py
"""
Algorand blockchain integration using py-algorand-sdk.

Operates in two modes:
  - DEMO mode  (default): simulates wallet and transactions without a real node.
  - LIVE mode:            requires a valid Algorand Testnet node URL + account mnemonic.

Set environment variables to enable live mode:
    ALGO_NODE_URL  = "https://testnet-api.algonode.cloud"
    ALGO_INDEXER   = "https://testnet-idx.algonode.cloud"
    ALGO_MNEMONIC  = "your twenty five word mnemonic phrase here ..."
"""
from __future__ import annotations

import json
import logging
import os
import random
import string
from datetime import datetime

logger = logging.getLogger("medcore.algorand")

# Optional live SDK imports — gracefully degraded if not installed or misconfigured
try:
    import algosdk
    from algosdk import account, mnemonic as mnemonic_mod, transaction
    from algosdk.v2client import algod, indexer
    _SDK_AVAILABLE = True
except ImportError:
    _SDK_AVAILABLE = False
    logger.warning("py-algorand-sdk not installed — running in demo mode")


class AlgorandClient:
    """Thin wrapper around the Algorand SDK with a demo fallback."""

    def __init__(self) -> None:
        self._demo    = True
        self._address: str | None = None
        self._balance: float = 0.0
        self._algod_client = None
        self._indexer_client = None

        node_url  = os.getenv("ALGO_NODE_URL")
        algo_mnem = os.getenv("ALGO_MNEMONIC")

        if _SDK_AVAILABLE and node_url and algo_mnem:
            try:
                self._algod_client = algod.AlgodClient(
                    algod_token="",
                    algod_address=node_url,
                    headers={"X-API-Key": os.getenv("ALGO_API_KEY", "")},
                )
                private_key  = mnemonic_mod.to_private_key(algo_mnem)
                self._address = account.address_from_private_key(private_key)
                self._private_key = private_key
                self._demo = False
                logger.info("Algorand live mode — address: %s", self._address[:12])
            except Exception as exc:
                logger.warning("Algorand live init failed (%s) — falling back to demo", exc)

        if self._demo:
            self._address = _gen_algo_address()
            self._balance = round(random.uniform(50, 450), 3)
            self._private_key = None

    # ── Public API ────────────────────────────────────────────────────────────
    @property
    def connected(self) -> bool:
        return self._address is not None

    @property
    def address(self) -> str | None:
        return self._address

    @property
    def balance(self) -> float:
        return self._balance

    @property
    def mode(self) -> str:
        return "live" if not self._demo else "demo"

    async def anchor_purchase_order(self, po_id: str, po_data: dict) -> dict:
        """
        Anchor a purchase order to Algorand as a zero-ALGO note transaction.
        Returns a dict with tx_hash and block_num.
        """
        if self._demo:
            return await self._demo_anchor(po_id, po_data)
        return await self._live_anchor(po_id, po_data)

    async def get_account_balance(self) -> float:
        """Refresh and return ALGO balance."""
        if self._demo:
            return self._balance
        try:
            info = self._algod_client.account_info(self._address)
            self._balance = info["amount"] / 1_000_000  # microALGO → ALGO
            return self._balance
        except Exception as exc:
            logger.error("Balance fetch failed: %s", exc)
            return self._balance

    # ── Demo implementation ───────────────────────────────────────────────────
    async def _demo_anchor(self, po_id: str, po_data: dict) -> dict:
        import asyncio
        await asyncio.sleep(1.6)          # simulate network round-trip
        tx_hash  = _gen_tx_id()
        block    = 47892341 + random.randint(1, 500)
        logger.info("[DEMO] PO %s anchored → TX %s  Block #%d", po_id, tx_hash[:12], block)
        return {
            "tx_hash":   tx_hash,
            "block_num": block,
            "explorer":  f"https://testnet.algoexplorer.io/tx/{tx_hash}",
            "mode":      "demo",
            "timestamp": datetime.utcnow().isoformat(),
        }

    # ── Live implementation ───────────────────────────────────────────────────
    async def _live_anchor(self, po_id: str, po_data: dict) -> dict:
        import asyncio
        try:
            params = self._algod_client.suggested_params()
            note   = json.dumps({"po_id": po_id, "app": "MedCore", **po_data}, default=str).encode()
            txn    = transaction.PaymentTxn(
                sender=self._address,
                sp=params,
                receiver=self._address,   # self-send (0 ALGO note-only)
                amt=0,
                note=note,
            )
            signed  = txn.sign(self._private_key)
            tx_id   = self._algod_client.send_transaction(signed)

            # Wait for confirmation (up to 5 rounds)
            result  = transaction.wait_for_confirmation(self._algod_client, tx_id, 5)
            block   = result.get("confirmed-round", 0)

            logger.info("[LIVE] PO %s anchored → TX %s  Block #%d", po_id, tx_id, block)
            return {
                "tx_hash":   tx_id,
                "block_num": block,
                "explorer":  f"https://testnet.algoexplorer.io/tx/{tx_id}",
                "mode":      "live",
                "timestamp": datetime.utcnow().isoformat(),
            }
        except Exception as exc:
            logger.error("Live anchor failed: %s — falling back to demo", exc)
            return await self._demo_anchor(po_id, po_data)


# ── helpers ───────────────────────────────────────────────────────────────────
def _gen_tx_id(length: int = 40) -> str:
    return "".join(random.choices(string.ascii_uppercase + string.digits, k=length))


def _gen_algo_address(length: int = 58) -> str:
    chars = string.ascii_uppercase + "234567"
    return "".join(random.choices(chars, k=length))


# Module-level singleton
algorand = AlgorandClient()
