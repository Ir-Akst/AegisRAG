"""Path resolution helpers for AegisRAG / TrustRAG backend modules."""

from __future__ import annotations

from pathlib import Path

BACKEND_ROOT: Path = Path(__file__).resolve().parents[3]
REPO_ROOT: Path = BACKEND_ROOT.parent if BACKEND_ROOT.name == "backend" else BACKEND_ROOT


def resolve_project_path(path_like: str | Path) -> Path:
    """Resolve a relative project path across CWD, backend root, and repository root.

    Preserves absolute paths and non-existent paths (falling back to CWD/candidate)
    without breaking tests that pass temporary or nonexistent paths.
    """
    p = Path(path_like)
    if p.is_absolute() or p.exists():
        return p
    for base in (BACKEND_ROOT, REPO_ROOT):
        candidate = base / p
        if candidate.exists():
            return candidate
    return p


def resolve_frontend_dir(frontend_dir: str | Path | None) -> Path | None:
    """Resolve frontend directory from explicit path or default relative location."""
    if frontend_dir is None:
        return None
    p = Path(frontend_dir)
    if p.is_dir():
        return p
    if str(frontend_dir) == "frontend":
        for base in (BACKEND_ROOT, REPO_ROOT):
            candidate = base / "frontend"
            if candidate.is_dir():
                return candidate
    return p if p.is_dir() else None
