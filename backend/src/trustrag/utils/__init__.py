# src/trustrag/utils/__init__.py
"""Utility package for TrustRAG.

Provides reproducibility helpers and other shared utilities.
"""

from .logging import get_logger
from .paths import BACKEND_ROOT, REPO_ROOT, resolve_frontend_dir, resolve_project_path
from .repro import set_random_seed, get_hardware_info

__all__ = [
    "BACKEND_ROOT",
    "REPO_ROOT",
    "get_logger",
    "resolve_frontend_dir",
    "resolve_project_path",
    "set_random_seed",
    "get_hardware_info",
]

