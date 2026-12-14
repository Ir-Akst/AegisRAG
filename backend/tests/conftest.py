"""Pytest configuration for AegisRAG / TrustRAG backend test suite."""

from __future__ import annotations

import sys
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
SRC_ROOT = BACKEND_ROOT / "src"

for path_entry in (str(SRC_ROOT), str(BACKEND_ROOT)):
    if path_entry not in sys.path:
        sys.path.insert(0, path_entry)
