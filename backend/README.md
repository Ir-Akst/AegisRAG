# AegisRAG Backend (TrustRAG Core Engine & Operational API)

The `backend/` directory houses the complete Python security pipeline, REST API server, YAML/Pydantic configurations, validation tools, and backend test suite. The internal Python package remains `trustrag` to preserve all imports, model checkpoints, and research reproducibility.

## Directory Layout

```text
backend/
  src/trustrag/       # Core defense modules: guardrails (G1), detection (G2 MSD),
                      # retrieval & generator boundary, generation, verification (G3),
                      # srm, adaptive, serving, pipeline, api, utils
  configs/            # base.yaml, datasets.yaml, adaptive calibrators, release configs
  tests/              # Unit, integration, and evaluation suites
  scripts/            # E2E and report generation scripts
  tools/              # Spec validation, data prep, training, evaluation tools
  pydantic_stub/      # Fallback stub for minimal environments
  Dockerfile          # Multi-stage Python 3.12 API server image
  Makefile            # install, lint, type, test, serve, ci
  pyproject.toml      # Package metadata, pytest & mypy configuration
  requirements*.txt   # Dependency specifications and lockfiles
  .env.example        # Backend environment template
```

## Running Independently

```bash
cd backend
python -m venv .venv
# Linux/macOS: source .venv/bin/activate
# Windows PowerShell: .\.venv\Scripts\Activate.ps1

pip install -r requirements.txt aiohttp
cp .env.example .env

# Start API server (automatically resolves ../frontend if built, or run API-only)
PYTHONPATH=src python -m trustrag.api.server --host 127.0.0.1 --port 8000
```

## Testing & Validation

```bash
cd backend
PYTHONPATH=src:. pytest -q
PYTHONPATH=src:. python tools/spec_validation/run_all_validations.py
ruff check src tests
```
